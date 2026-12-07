-- ============================================================
-- BAZAARLY - E-commerce Store Database (Supabase)
-- Supabase Dashboard -> SQL Editor -> New query -> paste ALL -> Run
-- Tables + demo accounts + sample products + reviews + instructions.
-- SAFE TO RE-RUN (existing data ko duplicate nahi karta).
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- TABLES ----------

-- Users of the store: admin / seller / customer
create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  email         text not null unique,
  password_hash text not null,                 -- bcrypt hash (auth handled by the Express backend)
  role          text not null default 'customer' check (role in ('admin','seller','customer')),
  status        text not null default 'active' check (status in ('active','banned')),
  created_at    timestamptz not null default now()
);

-- Product categories (Clothes, Shoes, Watches, ...)
create table if not exists categories (
  id   uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
);

-- Products added by sellers
create table if not exists products (
  id          uuid primary key default gen_random_uuid(),
  seller_id   uuid references users(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  title       text not null,
  description text not null default '',
  price       numeric(12,2) not null check (price >= 0),
  stock       int not null default 10,
  image_url   text,
  status      text not null default 'active' check (status in ('active','blocked')),
  created_at  timestamptz not null default now()
);

create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_seller on products(seller_id);

-- Customer reviews on seller products (1 review per customer per product)
create table if not exists reviews (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references products(id) on delete cascade,
  customer_id uuid references users(id) on delete set null,
  rating      int not null check (rating between 1 and 5),
  comment     text not null default '',
  created_at  timestamptz not null default now(),
  unique (product_id, customer_id)
);

create index if not exists idx_reviews_product on reviews(product_id);

-- Instructions posted by admin, visible on the seller dashboard
create table if not exists instructions (
  id        uuid primary key default gen_random_uuid(),
  admin_id  uuid references users(id) on delete set null,
  title     text not null,
  body      text not null default '',
  created_at timestamptz not null default now()
);

-- Forgot-password tokens (1 hour validity)
create table if not exists reset_tokens (
  token      text primary key,
  user_id    uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Customer orders
create table if not exists orders (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid references users(id) on delete set null,
  total       numeric(12,2) not null default 0,
  status      text not null default 'pending' check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  created_at  timestamptz not null default now()
);

-- Items inside each order (price/title snapshot at purchase time)
create table if not exists order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  title      text not null,
  price      numeric(12,2) not null,
  qty        int not null default 1
);

-- ---------- ROW LEVEL SECURITY OFF ----------
-- Permissions Express backend (JWT + roles) khud check karta hai, is liye
-- publishable key se pura access chahiye. Dashboard se tables banate waqt
-- RLS khud on ho jata hai - yeh usay off karta hai (warna site khali dikhti hai).
alter table users        disable row level security;
alter table categories   disable row level security;
alter table products     disable row level security;
alter table reviews      disable row level security;
alter table instructions disable row level security;
alter table reset_tokens disable row level security;
alter table orders       disable row level security;
alter table order_items  disable row level security;

-- ---------- SEED DATA (same as the local demo data) ----------

INSERT INTO categories (name, slug) VALUES
  ('Clothes', 'clothes'),
  ('Shoes', 'shoes'),
  ('Watches', 'watches'),
  ('Electronics', 'electronics'),
  ('Bags', 'bags')
ON CONFLICT (slug) DO NOTHING;

-- Demo accounts. Passwords:
--   admin@shop.com      -> Admin@123     (admin - manages the website)
--   ali@shop.com        -> Seller@123    (seller - Ali Traders)
--   sana@shop.com       -> Seller@123    (seller - Sana Collection)
--   customer@shop.com   -> Customer@123  (normal customer)
INSERT INTO users (name, email, password_hash, role) VALUES
  ('Store Admin', 'admin@shop.com', '$2b$10$dZkootUSgp5BavKDrR/aT.lXTyK2zAr1hxcc8R3JVvlv4ScK7EJNm', 'admin'),
  ('Ali Traders', 'ali@shop.com', '$2b$10$PtT80jbtftZq3UrSQapitevwl1Dsudf9xlSVLhVQTLP.uga9e4KZC', 'seller'),
  ('Sana Collection', 'sana@shop.com', '$2b$10$PtT80jbtftZq3UrSQapitevwl1Dsudf9xlSVLhVQTLP.uga9e4KZC', 'seller'),
  ('Ahmed Khan', 'customer@shop.com', '$2b$10$htZOPhH3ciCS7b2/NWdnou9qVDRQbELro/SvxoUlQDuHALtfd8NmO', 'customer')
ON CONFLICT (email) DO NOTHING;

-- Sample products (2 per category) from the two seller accounts
-- Sirf tab insert hota hai jab products table khali ho (re-run par duplicate nahi hota)
DO $seed$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM products LIMIT 1) THEN
    INSERT INTO products (seller_id, category_id, title, description, price, stock, image_url, created_at) VALUES
    ((SELECT id FROM users WHERE email = 'ali@shop.com'), (SELECT id FROM categories WHERE slug = 'clothes'),
     'Men''s Slim-Fit Denim Jacket', 'Premium quality slim-fit denim jacket for men. Durable cotton fabric with a modern cut, perfect for casual wear in every season. Available in classic blue wash.', 4999, 15, '/images/products/men-s-slim-fit-denim-jacket.svg', '2026-12-04T09:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'sana@shop.com'), (SELECT id FROM categories WHERE slug = 'clothes'),
     'Women''s Embroidered Lawn Kurta', 'Elegant embroidered lawn kurta with soft, breathable fabric. Traditional design with modern stitching, ideal for daily wear and small gatherings.', 2499, 30, '/images/products/women-s-embroidered-lawn-kurta.svg', '2026-12-04T14:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'ali@shop.com'), (SELECT id FROM categories WHERE slug = 'shoes'),
     'Sports Running Shoes - Air Flex', 'Lightweight running shoes with cushioned air-flex sole and breathable mesh upper. Extra ankle support for gym, jogging and daily walking.', 5499, 22, '/images/products/sports-running-shoes-air-flex.svg', '2026-12-04T19:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'sana@shop.com'), (SELECT id FROM categories WHERE slug = 'shoes'),
     'Traditional Peshawari Chappal', 'Hand-made pure leather Peshawari chappal with double stitching. Premium comfort with a royal traditional look, ideal with shalwar kameez.', 4299, 16, '/images/products/traditional-peshawari-chappal.svg', '2026-12-05T00:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'ali@shop.com'), (SELECT id FROM categories WHERE slug = 'watches'),
     'Classic Leather-Strap Watch', 'Minimalist analog watch with genuine leather strap and scratch-resistant glass. Water resistant, comes in a gift box. Perfect for formal wear.', 7999, 10, '/images/products/classic-leather-strap-watch.svg', '2026-12-05T05:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'sana@shop.com'), (SELECT id FROM categories WHERE slug = 'watches'),
     'Smart Fitness Watch Pro', 'Smart watch with heart-rate monitor, step counter, sleep tracking and notifications. 7-day battery life, works with Android and iPhone.', 9999, 9, '/images/products/smart-fitness-watch-pro.svg', '2026-12-05T10:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'ali@shop.com'), (SELECT id FROM categories WHERE slug = 'electronics'),
     'Wireless Bluetooth Earbuds', 'True wireless earbuds with HD mic, touch controls and fast charging case. Deep bass sound with 24-hour total playtime.', 4599, 35, '/images/products/wireless-bluetooth-earbuds.svg', '2026-12-05T15:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'sana@shop.com'), (SELECT id FROM categories WHERE slug = 'electronics'),
     'Portable Power Bank 20000mAh', 'High-capacity power bank with dual USB outputs and fast-charging input. LED battery indicator, safe against overcharging.', 5299, 24, '/images/products/portable-power-bank-20000mah.svg', '2026-12-05T20:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'ali@shop.com'), (SELECT id FROM categories WHERE slug = 'bags'),
     'Leather Laptop Bag', 'Professional leather laptop bag fits up to 15.6 inch laptops. Padded compartment, organizer pockets and adjustable shoulder strap.', 7499, 11, '/images/products/leather-laptop-bag.svg', '2026-12-06T01:45:11.889Z'),
    ((SELECT id FROM users WHERE email = 'sana@shop.com'), (SELECT id FROM categories WHERE slug = 'bags'),
     'Women''s Premium Handbag', 'Spacious premium handbag with gold-tone hardware and 3 inner compartments. Comes with a matching sling strap for 2-in-1 styling.', 5999, 17, '/images/products/women-s-premium-handbag.svg', '2026-12-06T06:45:11.889Z');
  END IF;
END
$seed$;

-- Sample customer reviews (customer@shop.com ne 3 products rate kiye hain)
INSERT INTO reviews (product_id, customer_id, rating, comment)
SELECT p.id, u.id, v.rating, v.comment
FROM (VALUES
  ('Men''s Slim-Fit Denim Jacket', 5, 'Bohat aala quality! Fabric bohat soft hai aur fitting perfect. Fully recommended.'),
  ('Sports Running Shoes - Air Flex', 4, 'Comfortable shoes, gym ke liye perfect. Delivery 3 din mein ho gayi.'),
  ('Smart Fitness Watch Pro', 5, 'Battery life zabardast hai, 6 din chali. Heart rate sensor bhi accurate hai.')
) AS v(title, rating, comment)
JOIN products p ON p.title = v.title
JOIN users u ON u.email = 'customer@shop.com'
ON CONFLICT (product_id, customer_id) DO NOTHING;

-- Sample admin instructions (sellers ke dashboard par nazar aati hain)
DO $seed2$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM instructions LIMIT 1) THEN
    INSERT INTO instructions (admin_id, title, body, created_at) VALUES
      ((SELECT id FROM users WHERE email = 'admin@shop.com'),
       'Product images zaroor lagayein',
       'Har product ke saath clear image ka URL add karein. Bina image wale products store se hataye ja sakte hain. Image 800x800 size mein best lagti hai.',
       now() - interval '30 hours'),
      ((SELECT id FROM users WHERE email = 'admin@shop.com'),
       'Prices aur stock update rakhein',
       'Jab stock khatam ho jaye to product edit kar ke stock 0 kar dein ya delete kar dein. Ghalat price wale products customer complaints ka sabab bante hain.',
       now() - interval '10 hours');
  END IF;
END
$seed2$;

-- One demo order (customer already shopped once) so the dashboards are not empty
DO $seed3$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM orders LIMIT 1) THEN
    INSERT INTO orders (customer_id, total, status, created_at) VALUES (
      (SELECT id FROM users WHERE email = 'customer@shop.com'),
      15997.00, 'shipped', now() - interval '2 days'
    );
    INSERT INTO order_items (order_id, product_id, title, price, qty)
    SELECT o.id, p.id, p.title, p.price, v.qty
    FROM (VALUES
      ('Men''s Slim-Fit Denim Jacket', 1),
      ('Sports Running Shoes - Air Flex', 2)
    ) AS v(title, qty)
    JOIN products p ON p.title = v.title
    JOIN orders o ON o.customer_id = (SELECT id FROM users WHERE email = 'customer@shop.com');
  END IF;
END
$seed3$;

-- ============================================================
-- NOTES
-- 1. Express backend .env se connect hota hai:
--      SUPABASE_URL=https://zlgnemolirnfaiiijgmo.supabase.co
--      SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
-- 2. RLS off hai is liye publishable key se pura access milta hai;
--    auth + roles Express backend enforce karta hai (JWT).
-- ============================================================

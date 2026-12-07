// Shared seed data used by BOTH the local demo store and the Supabase SQL generator.
// Categories -> slug used across app; sellers referenced by email.

const categories = [
  { name: 'Clothes', slug: 'clothes' },
  { name: 'Shoes', slug: 'shoes' },
  { name: 'Watches', slug: 'watches' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Bags', slug: 'bags' },
];

// Plain passwords (local store hashes them at runtime; SQL uses pre-computed bcrypt hashes)
const users = [
  { name: 'Store Admin', email: 'admin@shop.com', password: 'Admin@123', role: 'admin' },
  { name: 'Ali Traders', email: 'ali@shop.com', password: 'Seller@123', role: 'seller' },
  { name: 'Sana Collection', email: 'sana@shop.com', password: 'Seller@123', role: 'seller' },
  { name: 'Ahmed Khan', email: 'customer@shop.com', password: 'Customer@123', role: 'customer' },
];

// 10 sample products (2 per category, split across both seller accounts)
const products = [
  // ---------- Clothes ----------
  { title: "Men's Slim-Fit Denim Jacket", price: 4999, stock: 15, category: 'clothes', seller: 'ali@shop.com',
    description: 'Premium quality slim-fit denim jacket for men. Durable cotton fabric with a modern cut, perfect for casual wear in every season. Available in classic blue wash.' },
  { title: "Women's Embroidered Lawn Kurta", price: 2499, stock: 30, category: 'clothes', seller: 'sana@shop.com',
    description: 'Elegant embroidered lawn kurta with soft, breathable fabric. Traditional design with modern stitching, ideal for daily wear and small gatherings.' },

  // ---------- Shoes ----------
  { title: 'Sports Running Shoes - Air Flex', price: 5499, stock: 22, category: 'shoes', seller: 'ali@shop.com',
    description: 'Lightweight running shoes with cushioned air-flex sole and breathable mesh upper. Extra ankle support for gym, jogging and daily walking.' },
  { title: 'Traditional Peshawari Chappal', price: 4299, stock: 16, category: 'shoes', seller: 'sana@shop.com',
    description: 'Hand-made pure leather Peshawari chappal with double stitching. Premium comfort with a royal traditional look, ideal with shalwar kameez.' },

  // ---------- Watches ----------
  { title: 'Classic Leather-Strap Watch', price: 7999, stock: 10, category: 'watches', seller: 'ali@shop.com',
    description: 'Minimalist analog watch with genuine leather strap and scratch-resistant glass. Water resistant, comes in a gift box. Perfect for formal wear.' },
  { title: 'Smart Fitness Watch Pro', price: 9999, stock: 9, category: 'watches', seller: 'sana@shop.com',
    description: 'Smart watch with heart-rate monitor, step counter, sleep tracking and notifications. 7-day battery life, works with Android and iPhone.' },

  // ---------- Electronics ----------
  { title: 'Wireless Bluetooth Earbuds', price: 4599, stock: 35, category: 'electronics', seller: 'ali@shop.com',
    description: 'True wireless earbuds with HD mic, touch controls and fast charging case. Deep bass sound with 24-hour total playtime.' },
  { title: 'Portable Power Bank 20000mAh', price: 5299, stock: 24, category: 'electronics', seller: 'sana@shop.com',
    description: 'High-capacity power bank with dual USB outputs and fast-charging input. LED battery indicator, safe against overcharging.' },

  // ---------- Bags ----------
  { title: 'Leather Laptop Bag', price: 7499, stock: 11, category: 'bags', seller: 'ali@shop.com',
    description: 'Professional leather laptop bag fits up to 15.6 inch laptops. Padded compartment, organizer pockets and adjustable shoulder strap.' },
  { title: "Women's Premium Handbag", price: 5999, stock: 17, category: 'bags', seller: 'sana@shop.com',
    description: 'Spacious premium handbag with gold-tone hardware and 3 inner compartments. Comes with a matching sling strap for 2-in-1 styling.' },
];

module.exports = { categories, users, products };

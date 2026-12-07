# Bazaarly - Multi-Vendor E-commerce Store

Next.js (JavaScript) frontend + Express.js backend + Supabase database.
Admin / Seller / Customer roles, products, reviews, instructions, orders.

## Folder structure

```
bazaarly/
├── frontend/    # Next.js storefront (app/, components/, lib/ - RTK Query)
├── backend/     # Express API (routes/, store/, .env)
└── supabase/    # schema.sql - SQL Editor script (tables + demo data)
```

## Run kaise karein

**1. Database (ek dafa):** Supabase Dashboard -> SQL Editor -> `supabase/schema.sql` paste kar ke Run.
(SQL phir se chalana safe hai - duplicate nahi banata.)

**2. Backend (Terminal 1):**
```bash
cd backend
npm install
npm start          # Express API -> http://localhost:4000
```
Supabase keys `backend/.env` mein pehle se hain. Server start hote waqt khud
probe karta hai: tables seeded hain to LIVE Supabase mode, warna local demo data.

**3. Frontend (Terminal 2):**
```bash
cd frontend
npm install
npm run dev        # Next.js -> http://localhost:3000
```
Frontend `/api/*` calls ko khud backend (port 4000) par forward karta hai
(`next.config.js` rewrites). Agar backend kisi aur port par ho to `next.config.js`
mein destination update kar dein.

## Demo accounts

| Role     | Email             | Password     |
|----------|-------------------|--------------|
| Admin    | admin@shop.com    | Admin@123    |
| Seller 1 | ali@shop.com      | Seller@123   |
| Seller 2 | sana@shop.com     | Seller@123   |
| Customer | customer@shop.com | Customer@123 |

## Features

- **Admin:** stats, products block/unblock/delete, users manage, orders status, sellers ke liye instructions post karna
- **Seller:** products add/edit/delete (title, description, image, price, stock), customer reviews dekhna, admin instructions parhna
- **Customer:** browsing + search + category filter, cart + checkout, order history, products par star reviews dena (sirf listed products)
- **Auth:** JWT login/signup/forgot-password, bcrypt hashes, role-based access
- **Data:** RTK Query (Redux Toolkit) saara data fetching, Supabase PostgREST behind the Express API

// Local JSON demo store - used when Supabase env keys are NOT provided.
// Mirrors the same interface as store/supabase.js so the rest of the server
// code does not care which database is behind it.
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { categories, users, products } = require('../seed-data');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let db = null;

function uid() {
  return global.crypto && global.crypto.randomUUID
    ? global.crypto.randomUUID()
    : require('crypto').randomBytes(16).toString('hex');
}

function load() {
  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    // Older db.json without the new tables - add empty arrays
    if (!db.reviews) db.reviews = [];
    if (!db.instructions) db.instructions = [];
  } else {
    db = { users: [], categories: [], products: [], reset_tokens: [], orders: [], order_items: [], reviews: [], instructions: [] };
    seed();
  }
  return db;
}

function save() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function seed() {
  const catIds = {};
  for (const c of categories) {
    const row = { id: uid(), name: c.name, slug: c.slug };
    catIds[c.slug] = row.id;
    db.categories.push(row);
  }
  const userIds = {};
  for (const u of users) {
    const row = {
      id: uid(),
      name: u.name,
      email: u.email,
      password_hash: bcrypt.hashSync(u.password, 10),
      role: u.role,
      status: 'active',
      created_at: new Date().toISOString(),
    };
    userIds[u.email] = row.id;
    db.users.push(row);
  }
  // Spread created_at over the last days so "Latest" ordering is realistic
  const now = Date.now();
  products.forEach((p, i) => {
    db.products.push({
      id: uid(),
      seller_id: userIds[p.seller],
      category_id: catIds[p.category],
      title: p.title,
      description: p.description,
      price: p.price,
      stock: p.stock,
      image_url: '/images/products/' + p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) + '.svg',
      status: 'active',
      created_at: new Date(now - (products.length - i) * 36e5 * 5).toISOString(),
    });
  });
  // One realistic demo order so the admin dashboard is not empty
  const denim = db.products.find(p => p.title.startsWith("Men's Slim-Fit Denim"));
  const shoes = db.products.find(p => p.title.startsWith('Sports Running Shoes'));
  if (denim && shoes) {
    const orderId = uid();
    const total = denim.price + shoes.price * 2;
    db.orders.push({
      id: orderId,
      customer_id: userIds['customer@shop.com'],
      total,
      status: 'shipped',
      created_at: new Date(now - 2 * 36e5 * 24).toISOString(),
    });
    db.order_items.push(
      { id: uid(), order_id: orderId, product_id: denim.id, title: denim.title, price: denim.price, qty: 1 },
      { id: uid(), order_id: orderId, product_id: shoes.id, title: shoes.title, price: shoes.price, qty: 2 }
    );
  }
  // Sample reviews from the demo customer (customer@shop.com)
  const customer = userIds['customer@shop.com'];
  const reviewTargets = [
    { title: "Men's Slim-Fit Denim Jacket", rating: 5, comment: 'Bohat aala quality! Fabric bohat soft hai aur fitting perfect. Fully recommended.' },
    { title: 'Sports Running Shoes - Air Flex', rating: 4, comment: 'Comfortable shoes, gym ke liye perfect. Delivery 3 din mein ho gayi.' },
    { title: 'Smart Fitness Watch Pro', rating: 5, comment: 'Battery life zabardast hai, 6 din chali. Heart rate sensor bhi accurate hai.' },
  ];
  for (const t of reviewTargets) {
    const prod = db.products.find(p => p.title === t.title);
    if (prod) {
      db.reviews.push({
        id: uid(),
        product_id: prod.id,
        customer_id: customer,
        rating: t.rating,
        comment: t.comment,
        created_at: new Date(now - 36e5 * 20).toISOString(),
      });
    }
  }
  // Sample instructions from the admin to sellers
  db.instructions.push(
    {
      id: uid(), admin_id: userIds['admin@shop.com'],
      title: 'Product images zaroor lagayein',
      body: 'Har product ke saath clear image ka URL add karein. Bina image wale products store se hataye ja sakte hain. Image 800x800 size mein best lagti hai.',
      created_at: new Date(now - 36e5 * 30).toISOString(),
    },
    {
      id: uid(), admin_id: userIds['admin@shop.com'],
      title: 'Prices aur stock update rakhein',
      body: 'Jab stock khatam ho jaye to product edit kar ke stock 0 kar dein ya delete kar dein. Ghalat price wale products customer complaints ka sabab bante hain.',
      created_at: new Date(now - 36e5 * 10).toISOString(),
    }
  );
  save();
  console.log('[local-store] Seeded %d users, %d categories, %d products', db.users.length, db.categories.length, db.products.length);
}

// ---------------- Categories ----------------
async function listCategories() {
  return [...db.categories];
}

// ---------------- Products ----------------
function ratingFor(productId) {
  const rs = db.reviews.filter(r => r.product_id === productId);
  return {
    rating_count: rs.length,
    rating_avg: rs.length ? Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 10) / 10 : null,
  };
}

function enrich(p) {
  const cat = db.categories.find(c => c.id === p.category_id);
  const seller = db.users.find(u => u.id === p.seller_id);
  return {
    ...p,
    ...ratingFor(p.id),
    category_name: cat ? cat.name : null,
    category_slug: cat ? cat.slug : null,
    seller_name: seller ? seller.name : null,
    seller_email: seller ? seller.email : null,
  };
}

async function listProducts(opts = {}) {
  let rows = db.products.filter(p => p.status === 'active' || opts.includeBlocked);
  if (opts.category) {
    const cat = db.categories.find(c => c.slug === opts.category);
    rows = cat ? rows.filter(p => p.category_id === cat.id) : [];
  }
  if (opts.sellerId) rows = rows.filter(p => p.seller_id === opts.sellerId);
  if (opts.q) {
    const q = String(opts.q).toLowerCase();
    rows = rows.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }
  rows = [...rows];
  if (opts.sort === 'price_asc') rows.sort((a, b) => a.price - b.price);
  else if (opts.sort === 'price_desc') rows.sort((a, b) => b.price - a.price);
  else rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  if (opts.limit) rows = rows.slice(0, Number(opts.limit));
  return rows.map(enrich);
}

async function getProduct(id) {
  const p = db.products.find(x => x.id === id);
  return p ? enrich(p) : null;
}

async function createProduct(data) {
  const row = {
    id: uid(),
    seller_id: data.seller_id,
    category_id: data.category_id,
    title: data.title,
    description: data.description || '',
    price: data.price,
    stock: data.stock ?? 10,
    image_url: data.image_url || '/images/products/placeholder.svg',
    status: 'active',
    created_at: new Date().toISOString(),
  };
  db.products.unshift(row);
  save();
  return enrich(row);
}

async function updateProduct(id, data) {
  const p = db.products.find(x => x.id === id);
  if (!p) return null;
  const allowed = ['title', 'description', 'price', 'stock', 'image_url', 'category_id', 'status'];
  for (const k of allowed) if (data[k] !== undefined) p[k] = data[k];
  save();
  return enrich(p);
}

async function deleteProduct(id) {
  const i = db.products.findIndex(x => x.id === id);
  if (i === -1) return false;
  db.products.splice(i, 1);
  // Reviews belong to the product - remove them too
  db.reviews = db.reviews.filter(r => r.product_id !== id);
  save();
  return true;
}

// ---------------- Reviews (customer -> seller products) ----------------
function reviewOut(r) {
  const u = db.users.find(x => x.id === r.customer_id);
  const p = db.products.find(x => x.id === r.product_id);
  return { ...r, customer_name: u ? u.name : 'Customer', product_title: p ? p.title : null };
}

async function listReviewsByProduct(productId) {
  return db.reviews.filter(r => r.product_id === productId).map(reviewOut);
}

async function listReviewsBySeller(sellerId) {
  const myProducts = db.products.filter(p => p.seller_id === sellerId).map(p => p.id);
  return db.reviews.filter(r => myProducts.includes(r.product_id)).map(reviewOut);
}

async function upsertReview({ product_id, customer_id, rating, comment }) {
  const existing = db.reviews.find(r => r.product_id === product_id && r.customer_id === customer_id);
  if (existing) {
    existing.rating = rating;
    existing.comment = comment || '';
    existing.created_at = new Date().toISOString();
    save();
    return reviewOut(existing);
  }
  const row = { id: uid(), product_id, customer_id, rating, comment: comment || '', created_at: new Date().toISOString() };
  db.reviews.push(row);
  save();
  return reviewOut(row);
}

async function getReview(id) {
  const r = db.reviews.find(x => x.id === id);
  return r ? reviewOut(r) : null;
}

async function deleteReview(id) {
  const i = db.reviews.findIndex(x => x.id === id);
  if (i === -1) return false;
  db.reviews.splice(i, 1);
  save();
  return true;
}

// ---------------- Instructions (admin -> sellers) ----------------
function instructionOut(i) {
  const u = db.users.find(x => x.id === i.admin_id);
  return { ...i, admin_name: u ? u.name : 'Admin' };
}

async function listInstructions() {
  return [...db.instructions].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(instructionOut);
}

async function createInstruction({ admin_id, title, body }) {
  const row = { id: uid(), admin_id, title, body: body || '', created_at: new Date().toISOString() };
  db.instructions.unshift(row);
  save();
  return instructionOut(row);
}

async function deleteInstruction(id) {
  const i = db.instructions.findIndex(x => x.id === id);
  if (i === -1) return false;
  db.instructions.splice(i, 1);
  save();
  return true;
}

// ---------------- Users ----------------
async function findUserByEmail(email) {
  return db.users.find(u => u.email.toLowerCase() === String(email).toLowerCase()) || null;
}
async function findUserById(id) {
  return db.users.find(u => u.id === id) || null;
}
async function createUser({ name, email, password_hash, role }) {
  const row = { id: uid(), name, email, password_hash, role, status: 'active', created_at: new Date().toISOString() };
  db.users.push(row);
  save();
  return row;
}
async function updateUser(id, data) {
  const u = db.users.find(x => x.id === id);
  if (!u) return null;
  for (const k of ['name', 'role', 'status', 'password_hash']) if (data[k] !== undefined) u[k] = data[k];
  save();
  return u;
}
async function listUsers() {
  return db.users.map(({ password_hash, ...rest }) => rest);
}
async function deleteUser(id) {
  const i = db.users.findIndex(x => x.id === id);
  if (i === -1) return false;
  db.users.splice(i, 1);
  save();
  return true;
}

// ---------------- Reset tokens ----------------
async function createResetToken({ token, user_id, expires_at }) {
  db.reset_tokens.push({ token, user_id, expires_at, created_at: new Date().toISOString() });
  save();
}
async function findResetToken(token) {
  const t = db.reset_tokens.find(x => x.token === token);
  if (!t) return null;
  if (new Date(t.expires_at) < new Date()) return null;
  return t;
}
async function deleteResetToken(token) {
  db.reset_tokens = db.reset_tokens.filter(x => x.token !== token);
  save();
}

// ---------------- Orders ----------------
async function createOrder({ customer_id, items, total }) {
  const order = {
    id: uid(),
    customer_id,
    total,
    status: 'pending',
    created_at: new Date().toISOString(),
  };
  db.orders.unshift(order);
  for (const it of items) {
    db.order_items.push({
      id: uid(),
      order_id: order.id,
      product_id: it.product_id,
      title: it.title,
      price: it.price,
      qty: it.qty,
    });
  }
  save();
  return order;
}

function withItems(orders) {
  return orders.map(o => ({
    ...o,
    customer_name: (db.users.find(u => u.id === o.customer_id) || {}).name || 'Guest',
    items: db.order_items.filter(i => i.order_id === o.id),
  }));
}

async function listOrdersByCustomer(customerId) {
  return withItems(db.orders.filter(o => o.customer_id === customerId));
}
async function listAllOrders() {
  return withItems([...db.orders]);
}
async function updateOrderStatus(id, status) {
  const o = db.orders.find(x => x.id === id);
  if (!o) return null;
  o.status = status;
  save();
  return o;
}

// ---------------- Stats ----------------
async function stats() {
  const revenue = db.orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0);
  return {
    users: db.users.length,
    sellers: db.users.filter(u => u.role === 'seller').length,
    products: db.products.length,
    orders: db.orders.length,
    revenue,
  };
}

module.exports = {
  mode: 'local',
  load,
  listCategories,
  listProducts, getProduct, createProduct, updateProduct, deleteProduct,
  listReviewsByProduct, listReviewsBySeller, upsertReview, deleteReview, getReview,
  listInstructions, createInstruction, deleteInstruction,
  findUserByEmail, findUserById, createUser, updateUser, listUsers, deleteUser,
  createResetToken, findResetToken, deleteResetToken,
  createOrder, listOrdersByCustomer, listAllOrders, updateOrderStatus,
  stats,
};

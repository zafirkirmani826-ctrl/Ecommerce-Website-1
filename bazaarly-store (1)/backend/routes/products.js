const express = require('express');
const jwt = require('jsonwebtoken');
const store = require('../store');
const { authRequired, roleRequired, JWT_SECRET } = require('../middleware');

const router = express.Router();

function optionalAuth(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try { return jwt.verify(token, JWT_SECRET); } catch (e) { return null; }
}

// GET /api/products?category=&q=&sort=&limit=&seller=me&all=1
router.get('/', async (req, res) => {
  try {
    const opts = {
      category: req.query.category,
      q: req.query.q,
      sort: req.query.sort,
      limit: req.query.limit,
    };
    const user = optionalAuth(req);
    if (req.query.seller === 'me') {
      if (!user) return res.status(401).json({ error: 'Login required' });
      opts.sellerId = user.id;
      opts.includeBlocked = true; // seller sees own blocked products too
    }
    if (req.query.all === '1' && user && user.role === 'admin') {
      opts.includeBlocked = true;
    }
    res.json({ products: await store.listProducts(opts) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const p = await store.getProduct(req.params.id);
    if (!p) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: p });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/products  (seller or admin)
router.post('/', authRequired, roleRequired('seller', 'admin'), async (req, res) => {
  try {
    const { title, description, price, stock, image_url, category_id } = req.body || {};
    if (!title || price === undefined || !category_id) {
      return res.status(400).json({ error: 'Title, price and category are required' });
    }
    const p = Number(price);
    if (Number.isNaN(p) || p <= 0) return res.status(400).json({ error: 'Price must be a positive number' });
    const product = await store.createProduct({
      seller_id: req.user.id,
      category_id,
      title: String(title).trim(),
      description: String(description || '').trim(),
      price: p,
      stock: stock === undefined || stock === '' ? 10 : Number(stock),
      image_url: (image_url || '').trim(),
    });
    res.json({ product });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/products/:id  (owner seller or admin)
router.put('/:id', authRequired, roleRequired('seller', 'admin'), async (req, res) => {
  try {
    const existing = await store.getProduct(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    if (req.user.role !== 'admin' && existing.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own products' });
    }
    const patch = {};
    for (const k of ['title', 'description', 'price', 'stock', 'image_url', 'category_id', 'status']) {
      if (req.body[k] !== undefined) patch[k] = req.body[k];
    }
    if (patch.price !== undefined && (Number.isNaN(Number(patch.price)) || Number(patch.price) <= 0)) {
      return res.status(400).json({ error: 'Price must be a positive number' });
    }
    const product = await store.updateProduct(req.params.id, patch);
    res.json({ product });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/products/:id  (owner seller or admin)
router.delete('/:id', authRequired, roleRequired('seller', 'admin'), async (req, res) => {
  try {
    const existing = await store.getProduct(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Product not found' });
    if (req.user.role !== 'admin' && existing.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own products' });
    }
    await store.deleteProduct(req.params.id);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

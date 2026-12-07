const express = require('express');
const store = require('../store');
const { authRequired, roleRequired } = require('../middleware');

const router = express.Router();

// POST /api/orders  { items: [{ product_id, qty }] }  - customer checkout
router.post('/', authRequired, roleRequired('customer'), async (req, res) => {
  try {
    const items = req.body && Array.isArray(req.body.items) ? req.body.items : [];
    if (!items.length) return res.status(400).json({ error: 'Your cart is empty' });
    const detailed = [];
    let total = 0;
    for (const it of items) {
      const p = await store.getProduct(it.product_id);
      if (!p || p.status !== 'active') continue;
      const qty = Math.max(1, Math.min(Number(it.qty) || 1, Math.max(1, p.stock)));
      detailed.push({ product_id: p.id, title: p.title, price: Number(p.price), qty });
      total += Number(p.price) * qty;
    }
    if (!detailed.length) return res.status(400).json({ error: 'No valid products in cart' });
    const order = await store.createOrder({ customer_id: req.user.id, items: detailed, total });
    res.json({ order: { ...order, items: detailed } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/orders/mine - customer's own orders
router.get('/mine', authRequired, async (req, res) => {
  try { res.json({ orders: await store.listOrdersByCustomer(req.user.id) }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

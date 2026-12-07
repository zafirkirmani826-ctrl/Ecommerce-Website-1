const express = require('express');
const store = require('../store');
const { authRequired, roleRequired } = require('../middleware');

const router = express.Router();
router.use(authRequired, roleRequired('admin'));

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try { res.json(await store.stats()); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try { res.json({ users: await store.listUsers() }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/admin/users/:id  { role?, status? }
router.put('/users/:id', async (req, res) => {
  try {
    const patch = {};
    if (req.body.role && ['admin', 'seller', 'customer'].includes(req.body.role)) patch.role = req.body.role;
    if (req.body.status && ['active', 'banned'].includes(req.body.status)) patch.status = req.body.status;
    if (!Object.keys(patch).length) return res.status(400).json({ error: 'Nothing to update' });
    if (req.params.id === req.user.id && (patch.role !== 'admin' || patch.status === 'banned')) {
      return res.status(400).json({ error: 'You cannot demote or ban your own admin account' });
    }
    const user = await store.updateUser(req.params.id, patch);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const { password_hash, ...safe } = user;
    res.json({ user: safe });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot delete your own account' });
    await store.deleteUser(req.params.id);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/admin/orders
router.get('/orders', async (req, res) => {
  try { res.json({ orders: await store.listAllOrders() }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/admin/orders/:id  { status }
router.put('/orders/:id', async (req, res) => {
  try {
    const allowed = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status' });
    const order = await store.updateOrderStatus(req.params.id, req.body.status);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ order });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

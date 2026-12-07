const express = require('express');
const store = require('../store');
const { authRequired, roleRequired } = require('../middleware');

const router = express.Router();

// GET /api/instructions  - sellers (aur baqi logged-in users) admin ke instructions dekhte hain
router.get('/', authRequired, async (req, res) => {
  try {
    res.json({ instructions: await store.listInstructions() });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/instructions  { title, body }  - only admin can post instructions for sellers
router.post('/', authRequired, roleRequired('admin'), async (req, res) => {
  try {
    const { title, body } = req.body || {};
    if (!title || !String(title).trim()) return res.status(400).json({ error: 'Instruction title is required' });
    const instruction = await store.createInstruction({
      admin_id: req.user.id,
      title: String(title).trim().slice(0, 120),
      body: String(body || '').trim().slice(0, 2000),
    });
    res.json({ instruction });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/instructions/:id  - only admin
router.delete('/:id', authRequired, roleRequired('admin'), async (req, res) => {
  try {
    const ok = await store.deleteInstruction(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Instruction not found' });
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

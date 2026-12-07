const express = require('express');
const store = require('../store');
const { authRequired, roleRequired } = require('../middleware');

const router = express.Router();

// GET /api/categories
router.get('/', async (req, res) => {
  try { res.json({ categories: await store.listCategories() }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

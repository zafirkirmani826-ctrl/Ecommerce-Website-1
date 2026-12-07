const express = require('express');
const store = require('../store');
const { authRequired, roleRequired } = require('../middleware');

const router = express.Router();

// GET /api/reviews/product/:id  - public: all reviews of one product
router.get('/product/:id', async (req, res) => {
  try {
    res.json({ reviews: await store.listReviewsByProduct(req.params.id) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/reviews/mine  - seller: reviews written on MY products
router.get('/mine', authRequired, roleRequired('seller'), async (req, res) => {
  try {
    res.json({ reviews: await store.listReviewsBySeller(req.user.id) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/reviews  { product_id, rating, comment }  - customers only
router.post('/', authRequired, roleRequired('customer'), async (req, res) => {
  try {
    const { product_id, rating, comment } = req.body || {};
    const product = product_id ? await store.getProduct(product_id) : null;
    if (!product) return res.status(404).json({ error: 'Product not found - sirf listed products par review ho sakta hai' });
    const r = Number(rating);
    if (!Number.isInteger(r) || r < 1 || r > 5) return res.status(400).json({ error: 'Rating 1 se 5 ke beech honi chahiye' });
    const review = await store.upsertReview({
      product_id,
      customer_id: req.user.id,
      rating: r,
      comment: String(comment || '').trim().slice(0, 1000),
    });
    res.json({ review, updated: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/reviews/:id  - review owner or admin
router.delete('/:id', authRequired, async (req, res) => {
  try {
    const review = await store.getReview(req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found' });
    if (req.user.role !== 'admin' && review.customer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own review' });
    }
    await store.deleteReview(req.params.id);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

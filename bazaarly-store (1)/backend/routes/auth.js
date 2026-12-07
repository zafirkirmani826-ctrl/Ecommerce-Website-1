const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const store = require('../store');
const { signToken, authRequired } = require('../middleware');

const router = express.Router();

const publicUser = ({ password_hash, ...u }) => u;

// POST /api/auth/signup  { name, email, password, role: 'customer'|'seller' }
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
    if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address' });
    const safeRole = ['customer', 'seller'].includes(role) ? role : 'customer';
    const existing = await store.findUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'This email is already registered. Please login.' });
    const user = await store.createUser({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      password_hash: bcrypt.hashSync(String(password), 10),
      role: safeRole,
    });
    res.json({ user: publicUser(user), token: signToken(user) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/auth/login  { email, password }
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const user = await store.findUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });
    if (user.status === 'banned') return res.status(403).json({ error: 'This account has been suspended by the admin' });
    const ok = bcrypt.compareSync(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid email or password' });
    res.json({ user: publicUser(user), token: signToken(user) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/auth/me
router.get('/me', authRequired, async (req, res) => {
  try {
    const user = await store.findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'Account not found' });
    res.json({ user: publicUser(user) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/auth/forgot  { email }
// NOTE: demo project - no SMTP configured, so the reset link is returned here
// and shown on the screen. In production you would email this link instead.
router.post('/forgot', async (req, res) => {
  try {
    const { email } = req.body || {};
    const user = email ? await store.findUserByEmail(email) : null;
    if (!user) {
      // Do not leak which emails exist
      return res.json({ ok: true, message: 'If this email exists, a reset link has been generated.' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    await store.createResetToken({ token, user_id: user.id, expires_at: new Date(Date.now() + 36e5).toISOString() });
    res.json({
      ok: true,
      message: 'Reset link generated (demo mode - it is shown here instead of emailing).',
      reset_url: '/reset-password?token=' + token,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/auth/reset  { token, password }
router.post('/reset', async (req, res) => {
  try {
    const { token, password } = req.body || {};
    if (!token || !password) return res.status(400).json({ error: 'Token and new password are required' });
    if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const t = await store.findResetToken(token);
    if (!t) return res.status(400).json({ error: 'This reset link is invalid or has expired' });
    await store.updateUser(t.user_id, { password_hash: bcrypt.hashSync(String(password), 10) });
    await store.deleteResetToken(token);
    res.json({ ok: true, message: 'Password updated. You can login now.' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

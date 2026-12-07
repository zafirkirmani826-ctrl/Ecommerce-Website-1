// Bazaarly - Express backend API
// .env backend folder ke andar hai (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, JWT_SECRET)
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const store = require('./store');

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Tiny request logger
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) console.log(req.method, req.path);
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, mode: store.mode, time: new Date().toISOString() });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/instructions', require('./routes/instructions'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));

// 404 for unknown API routes
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log('[express] API listening on http://127.0.0.1:' + PORT + ' (mode: ' + store.mode + ')');
});

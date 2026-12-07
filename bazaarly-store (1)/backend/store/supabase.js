// Supabase-backed store - used when SUPABASE_URL + SUPABASE_SERVICE_KEY (or
// SUPABASE_ANON_KEY) are set in .env. Schema lives in supabase/schema.sql.
const { createClient } = require('@supabase/supabase-js');

function makeStore() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  const sb = createClient(url, key, { auth: { persistSession: false } });

  function unwrap({ data, error }, fallback = null) {
    if (error) throw new Error('Supabase: ' + error.message);
    return data === undefined ? fallback : data;
  }

  async function listCategories() {
    return unwrap(await sb.from('categories').select('*').order('name'));
  }

  const PRODUCT_SELECT = '*, categories(name, slug), users(name, email)';
  // When filtering by category slug we must use an !inner join, otherwise PostgREST
  // returns ALL products (the filter only applies to the embedded resource).
  const PRODUCT_SELECT_INNER = '*, categories!inner(name, slug), users(name, email)';

  function enrich(row) {
    return {
      ...row,
      category_name: row.categories ? row.categories.name : null,
      category_slug: row.categories ? row.categories.slug : null,
      seller_name: row.users ? row.users.name : null,
      seller_email: row.users ? row.users.email : null,
      categories: undefined,
      users: undefined,
    };
  }

  async function listProducts(opts = {}) {
    let q = sb.from('products').select(opts.category ? PRODUCT_SELECT_INNER : PRODUCT_SELECT);
    if (!opts.includeBlocked) q = q.eq('status', 'active');
    if (opts.category) q = q.eq('categories.slug', opts.category);
    if (opts.sellerId) q = q.eq('seller_id', opts.sellerId);
    if (opts.q) q = q.or(`title.ilike.%${opts.q}%,description.ilike.%${opts.q}%`);
    q = opts.sort === 'price_asc' ? q.order('price', { ascending: true })
      : opts.sort === 'price_desc' ? q.order('price', { ascending: false })
      : q.order('created_at', { ascending: false });
    if (opts.limit) q = q.limit(Number(opts.limit));
    const rows = unwrap(await q) || [];
    return attachRatings(rows.map(enrich));
  }

  async function getProduct(id) {
    const rows = unwrap(await sb.from('products').select(PRODUCT_SELECT).eq('id', id).limit(1)) || [];
    if (!rows[0]) return null;
    return (await attachRatings([enrich(rows[0])]))[0];
  }

  // ----- Reviews helpers -----
  // Attach rating_avg / rating_count to a list of products
  async function attachRatings(products) {
    if (!products.length) return products;
    const ids = products.map(p => p.id);
    let ratings = [];
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      ratings = ratings.concat(unwrap(await sb.from('reviews').select('product_id, rating').in('product_id', chunk)) || []);
    }
    for (const p of products) {
      const rs = ratings.filter(r => r.product_id === p.id);
      p.rating_count = rs.length;
      p.rating_avg = rs.length ? Math.round((rs.reduce((s, r) => s + Number(r.rating), 0) / rs.length) * 10) / 10 : null;
    }
    return products;
  }

  async function listReviewsByProduct(productId) {
    const rows = unwrap(await sb.from('reviews').select('*, users(name)').eq('product_id', productId).order('created_at', { ascending: false })) || [];
    return rows.map(r => ({ ...r, customer_name: r.users ? r.users.name : 'Customer', users: undefined }));
  }

  async function listReviewsBySeller(sellerId) {
    const rows = unwrap(await sb.from('reviews')
      .select('*, products!inner(id, title, seller_id), users(name)')
      .eq('products.seller_id', sellerId)
      .order('created_at', { ascending: false })) || [];
    return rows.map(r => ({
      id: r.id, product_id: r.product_id, rating: r.rating, comment: r.comment, created_at: r.created_at,
      product_title: r.products ? r.products.title : null,
      customer_name: r.users ? r.users.name : 'Customer',
      products: undefined, users: undefined,
    }));
  }

  async function upsertReview({ product_id, customer_id, rating, comment }) {
    // One review per customer per product - update if it already exists
    const existing = unwrap(await sb.from('reviews').select('*').eq('product_id', product_id).eq('customer_id', customer_id).maybeSingle());
    if (existing) {
      return unwrap(await sb.from('reviews').update({ rating, comment: comment || '' }).eq('id', existing.id).select('*, users(name)').single());
    }
    return unwrap(await sb.from('reviews').insert({ product_id, customer_id, rating, comment: comment || '' }).select('*, users(name)').single());
  }

  async function deleteReview(id) {
    unwrap(await sb.from('reviews').delete().eq('id', id));
    return true;
  }

  async function getReview(id) {
    return unwrap(await sb.from('reviews').select('*').eq('id', id).maybeSingle());
  }

  // ----- Instructions (admin -> sellers) -----
  async function listInstructions() {
    return unwrap(await sb.from('instructions').select('*, users(name)').order('created_at', { ascending: false })) || [];
  }
  async function createInstruction({ admin_id, title, body }) {
    return unwrap(await sb.from('instructions').insert({ admin_id, title, body: body || '' }).select('*, users(name)').single());
  }
  async function deleteInstruction(id) {
    unwrap(await sb.from('instructions').delete().eq('id', id));
    return true;
  }

  async function createProduct(d) {
    const row = unwrap(await sb.from('products').insert({
      seller_id: d.seller_id,
      category_id: d.category_id,
      title: d.title,
      description: d.description || '',
      price: d.price,
      stock: d.stock ?? 10,
      image_url: d.image_url || '/images/products/placeholder.svg',
      status: 'active',
    }).select(PRODUCT_SELECT).single());
    return enrich(row);
  }

  async function updateProduct(id, d) {
    const patch = {};
    for (const k of ['title', 'description', 'price', 'stock', 'image_url', 'category_id', 'status']) {
      if (d[k] !== undefined) patch[k] = d[k];
    }
    const row = unwrap(await sb.from('products').update(patch).eq('id', id).select(PRODUCT_SELECT).maybeSingle());
    return row ? enrich(row) : null;
  }

  async function deleteProduct(id) {
    unwrap(await sb.from('products').delete().eq('id', id));
    return true;
  }

  async function findUserByEmail(email) {
    const row = unwrap(await sb.from('users').select('*').ilike('email', email).maybeSingle());
    return row || null;
  }
  async function findUserById(id) {
    const row = unwrap(await sb.from('users').select('*').eq('id', id).maybeSingle());
    return row || null;
  }
  async function createUser({ name, email, password_hash, role }) {
    return unwrap(await sb.from('users').insert({ name, email, password_hash, role }).select('*').single());
  }
  async function updateUser(id, d) {
    const patch = {};
    for (const k of ['name', 'role', 'status', 'password_hash']) if (d[k] !== undefined) patch[k] = d[k];
    return unwrap(await sb.from('users').update(patch).eq('id', id).select('*').maybeSingle());
  }
  async function listUsers() {
    return unwrap(await sb.from('users').select('id, name, email, role, status, created_at').order('created_at', { ascending: false })) || [];
  }
  async function deleteUser(id) {
    unwrap(await sb.from('users').delete().eq('id', id));
    return true;
  }

  async function createResetToken(t) {
    unwrap(await sb.from('reset_tokens').insert(t));
  }
  async function findResetToken(token) {
    const row = unwrap(await sb.from('reset_tokens').select('*').eq('token', token).maybeSingle());
    if (!row) return null;
    if (new Date(row.expires_at) < new Date()) return null;
    return row;
  }
  async function deleteResetToken(token) {
    unwrap(await sb.from('reset_tokens').delete().eq('token', token));
  }

  async function createOrder({ customer_id, items, total }) {
    const order = unwrap(await sb.from('orders').insert({ customer_id, total, status: 'pending' }).select('*').single());
    const rows = items.map(it => ({
      order_id: order.id,
      product_id: it.product_id,
      title: it.title,
      price: it.price,
      qty: it.qty,
    }));
    unwrap(await sb.from('order_items').insert(rows));
    return order;
  }

  async function attachItems(orders) {
    if (!orders.length) return [];
    const ids = orders.map(o => o.id);
    let items = [];
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      items = items.concat(unwrap(await sb.from('order_items').select('*').in('order_id', chunk)) || []);
    }
    const usersRows = unwrap(await sb.from('users').select('id, name')) || [];
    return orders.map(o => ({
      ...o,
      customer_name: (usersRows.find(u => u.id === o.customer_id) || {}).name || 'Guest',
      items: items.filter(i => i.order_id === o.id),
    }));
  }

  async function listOrdersByCustomer(customerId) {
    const rows = unwrap(await sb.from('orders').select('*').eq('customer_id', customerId).order('created_at', { ascending: false })) || [];
    return attachItems(rows);
  }
  async function listAllOrders() {
    const rows = unwrap(await sb.from('orders').select('*').order('created_at', { ascending: false })) || [];
    return attachItems(rows);
  }
  async function updateOrderStatus(id, status) {
    return unwrap(await sb.from('orders').update({ status }).eq('id', id).select('*').maybeSingle());
  }

  async function stats() {
    const [usersCount, sellers, productsCount, ordersCount] = await Promise.all([
      unwrap(await sb.from('users').select('id', { count: 'exact', head: true }).then(r => r.count ?? unwrap(r, 0)), 0),
      unwrap(await sb.from('users').select('id', { count: 'exact', head: true }).eq('role', 'seller')),
      unwrap(await sb.from('products').select('id', { count: 'exact', head: true })),
      unwrap(await sb.from('orders').select('id, total, status')),
    ]);
    const orders = unwrap(await sb.from('orders').select('total, status')) || [];
    const revenue = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0);
    const n = r => (r && typeof r === 'object' && 'length' in r) ? r.length : (r ?? 0);
    return {
      users: n(usersCount),
      sellers: Array.isArray(sellers) ? sellers.length : n(sellers),
      products: n(productsCount),
      orders: n(ordersCount),
      revenue,
    };
  }

  return {
    mode: 'supabase',
    load: async () => {},
    listCategories,
    listProducts, getProduct, createProduct, updateProduct, deleteProduct,
    listReviewsByProduct, listReviewsBySeller, upsertReview, deleteReview, getReview,
    listInstructions, createInstruction, deleteInstruction,
    findUserByEmail, findUserById, createUser, updateUser, listUsers, deleteUser,
    createResetToken, findResetToken, deleteResetToken,
    createOrder, listOrdersByCustomer, listAllOrders, updateOrderStatus,
    stats,
  };
}

module.exports = { makeStore };

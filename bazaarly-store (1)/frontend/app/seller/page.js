'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { formatPrice, formatDate } from '@/lib/format';
import {
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useGetMyProductReviewsQuery,
  useGetInstructionsQuery,
} from '@/lib/apiSlice';

const EMPTY = { title: '', description: '', price: '', stock: '', image_url: '', category_id: '' };

function Stars({ value }) {
  return <span style={{ color: '#f59e0b', fontSize: 13, letterSpacing: 1 }}>{[1, 2, 3, 4, 5].map(n => (n <= value ? '★' : '☆')).join('')}</span>;
}

export default function SellerPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState('products');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState(null);

  // RTK Query - seller ke apne products, unke reviews, aur admin instructions
  const { data: myData, isLoading: loadingProducts } = useGetProductsQuery({ seller: 'me' }, { skip: !user || user.role !== 'seller' });
  const products = myData?.products || [];

  const { data: catData } = useGetCategoriesQuery();
  const categories = catData?.categories || [];

  const { data: revData } = useGetMyProductReviewsQuery(undefined, { skip: !user || user.role !== 'seller' });
  const reviews = revData?.reviews || [];

  const { data: instData } = useGetInstructionsQuery(undefined, { skip: !user });
  const instructions = instData?.instructions || [];

  const [createProduct, { isLoading: creating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: updating }] = useUpdateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();

  useEffect(() => {
    if (!loading && (!user || user.role !== 'seller')) router.replace('/login');
  }, [user, loading, router]);

  if (loading || !user || user.role !== 'seller') return <div className="spinner" />;

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    const payload = {
      title: form.title,
      description: form.description,
      price: Number(form.price),
      stock: form.stock === '' ? 10 : Number(form.stock),
      image_url: form.image_url,
      category_id: form.category_id,
    };
    try {
      if (editingId) {
        await updateProduct({ id: editingId, ...payload }).unwrap();
        setMsg({ ok: true, text: 'Product updated!' });
      } else {
        await createProduct(payload).unwrap();
        setMsg({ ok: true, text: 'Product added! Ab ye store mein nazar aayega.' });
      }
      setForm(EMPTY); setEditingId(null); setTab('products');
    } catch (err) {
      setMsg({ ok: false, text: err?.data?.error || 'Something went wrong' });
    }
  }

  function startEdit(p) {
    setEditingId(p.id);
    setForm({
      title: p.title, description: p.description || '', price: String(p.price),
      stock: String(p.stock ?? ''), image_url: p.image_url || '', category_id: p.category_id,
    });
    setTab('add');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function del(p) {
    if (!confirm('Delete "' + p.title + '"?')) return;
    try { await deleteProduct(p.id).unwrap(); }
    catch (err) { alert(err?.data?.error || 'Delete nahi hua'); }
  }

  const busy = creating || updating;
  const totalValue = products.reduce((s, p) => s + Number(p.price) * (p.stock || 0), 0);

  return (
    <div className="container">
      <div className="page-head">
        <h1>Seller Dashboard</h1>
        <p>Welcome, {user.name} - apne products manage karein</p>
      </div>

      {/* Admin ke instructions yahan nazar aate hain */}
      {instructions.length > 0 && (
        <div className="instructions-box">
          <div className="inst-title">Admin Instructions ({instructions.length})</div>
          {instructions.map(i => (
            <div className="inst-item" key={i.id}>
              <b>{i.title}</b>
              {i.body && <p>{i.body}</p>}
              <span className="muted" style={{ fontSize: 11.5 }}>by {i.admin_name || 'Admin'} - {formatDate(i.created_at)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="stat-grid">
        <div className="stat-card"><div className="ico">P</div><div className="label">My Products</div><div className="value">{products.length}</div></div>
        <div className="stat-card"><div className="ico">V</div><div className="label">Stock Value</div><div className="value">{formatPrice(totalValue)}</div></div>
        <div className="stat-card"><div className="ico">A</div><div className="label">Active</div><div className="value">{products.filter(p => p.status === 'active').length}</div></div>
        <div className="stat-card"><div className="ico">R</div><div className="label">My Reviews</div><div className="value">{reviews.length}</div></div>
      </div>

      <div className="tabs">
        <button className={'tab' + (tab === 'products' ? ' active' : '')} onClick={() => setTab('products')}>My Products</button>
        <button className={'tab' + (tab === 'reviews' ? ' active' : '')} onClick={() => setTab('reviews')}>
          Customer Reviews ({reviews.length})
        </button>
        <button className={'tab' + (tab === 'add' ? ' active' : '')} onClick={() => setTab('add')}>
          {editingId ? 'Edit Product' : '+ Add New Product'}
        </button>
      </div>

      {msg && <div className={'alert ' + (msg.ok ? 'alert-success' : 'alert-error')}>{msg.text}</div>}

      {tab === 'add' && (
        <div className="panel" style={{ maxWidth: 760 }}>
          <form onSubmit={submit}>
            <div className="field">
              <label>Product Title *</label>
              <input placeholder="e.g. Men's Leather Jacket" value={form.title} onChange={e => set('title', e.target.value)} required />
            </div>
            <div className="form-row">
              <div className="field">
                <label>Category *</label>
                <select value={form.category_id} onChange={e => set('category_id', e.target.value)} required>
                  <option value="">Select category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Price (Rs) *</label>
                <input type="number" min="1" step="1" placeholder="e.g. 2999" value={form.price} onChange={e => set('price', e.target.value)} required />
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label>Stock Quantity</label>
                <input type="number" min="0" placeholder="e.g. 15" value={form.stock} onChange={e => set('stock', e.target.value)} />
              </div>
              <div className="field">
                <label>Image URL</label>
                <input placeholder="https://..." value={form.image_url} onChange={e => set('image_url', e.target.value)} />
                <div className="hint">Image URL zaroor dein - bina image product ajeeb lagta hai.</div>
              </div>
            </div>
            <div className="field">
              <label>Description</label>
              <textarea placeholder="Product ki details: fabric, size, quality..." value={form.description} onChange={e => set('description', e.target.value)} />
            </div>
            <div className="flex">
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : editingId ? 'Update Product' : 'Add Product'}</button>
              {editingId && (
                <button type="button" className="btn btn-outline" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel Edit</button>
              )}
            </div>
          </form>
        </div>
      )}

      {tab === 'products' && (
        <div className="table-wrap">
          {loadingProducts ? <div className="spinner" /> : products.length === 0 ? (
            <div className="empty-state">
              <div className="big">No products yet</div>
              <p>Apna pehla product add karein!</p>
              <button className="btn btn-primary mt" onClick={() => setTab('add')}>+ Add Product</button>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td>
                      <div className="prod-cell">
                        <img className="prod-thumb" src={p.image_url || '/images/products/placeholder.svg'} alt="" />
                        <Link href={'/products/' + p.id} style={{ fontWeight: 600 }}>{p.title}</Link>
                      </div>
                    </td>
                    <td>{p.category_name}</td>
                    <td><b>{formatPrice(p.price)}</b></td>
                    <td>{p.stock}</td>
                    <td>{p.rating_count > 0 ? <span style={{ whiteSpace: 'nowrap' }}><Stars value={Math.round(p.rating_avg)} /> {p.rating_avg}</span> : <span className="muted">-</span>}</td>
                    <td><span className={'status-chip status-' + p.status}>{p.status}</span></td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-outline btn-sm" onClick={() => startEdit(p)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => del(p)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 'reviews' && (
        reviews.length === 0 ? (
          <div className="empty-state">
            <div className="big">No reviews yet</div>
            <p>Customers aapke products review karein ge to yahan nazar aayenge.</p>
          </div>
        ) : reviews.map(r => (
          <div className="review-card" key={r.id}>
            <div className="review-head">
              <Stars value={r.rating} />
              <b>{r.customer_name}</b>
              <span className="muted" style={{ fontSize: 12 }}>{formatDate(r.created_at)}</span>
            </div>
            <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>Product: <Link href={'/products/' + r.product_id} style={{ color: 'var(--primary)', fontWeight: 600 }}>{r.product_title}</Link></div>
            {r.comment && <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.6 }}>{r.comment}</p>}
          </div>
        ))
      )}
    </div>
  );
}

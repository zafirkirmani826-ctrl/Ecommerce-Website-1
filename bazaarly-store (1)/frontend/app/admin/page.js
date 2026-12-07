'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { formatPrice, formatDate } from '@/lib/format';
import {
  useGetProductsQuery,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetAdminStatsQuery,
  useGetAdminUsersQuery,
  useGetAdminOrdersQuery,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useUpdateAdminOrderMutation,
  useGetInstructionsQuery,
  useAddInstructionMutation,
  useDeleteInstructionMutation,
} from '@/lib/apiSlice';

export default function AdminPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const isAdmin = !loading && user && user.role === 'admin';
  const [tab, setTab] = useState('overview');

  // RTK Query - saara admin data, cache auto-refresh hota hai mutations ke baad
  const { data: stats } = useGetAdminStatsQuery(undefined, { skip: !isAdmin });
  const { data: prodData } = useGetProductsQuery({ all: '1' }, { skip: !isAdmin });
  const { data: userData } = useGetAdminUsersQuery(undefined, { skip: !isAdmin });
  const { data: orderData } = useGetAdminOrdersQuery(undefined, { skip: !isAdmin });
  const { data: instData } = useGetInstructionsQuery(undefined, { skip: !isAdmin });

  const products = prodData?.products || [];
  const users = userData?.users || [];
  const orders = orderData?.orders || [];
  const instructions = instData?.instructions || [];

  const [updateProduct] = useUpdateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();
  const [updateAdminUser] = useUpdateAdminUserMutation();
  const [deleteAdminUser] = useDeleteAdminUserMutation();
  const [updateAdminOrder] = useUpdateAdminOrderMutation();
  const [addInstruction, { isLoading: savingInst }] = useAddInstructionMutation();
  const [deleteInstruction] = useDeleteInstructionMutation();

  const [instTitle, setInstTitle] = useState('');
  const [instBody, setInstBody] = useState('');
  const [instMsg, setInstMsg] = useState(null);

  if (loading || !user || user.role !== 'admin') return <div className="spinner" />;

  async function setProductStatus(p, status) {
    try { await updateProduct({ id: p.id, status }).unwrap(); }
    catch (e) { alert(e?.data?.error || 'Action failed'); }
  }
  async function delProduct(p) {
    if (!confirm('Delete "' + p.title + '" permanently?')) return;
    try { await deleteProduct(p.id).unwrap(); }
    catch (e) { alert(e?.data?.error || 'Delete failed'); }
  }
  async function updateUser(u, patch) {
    try { await updateAdminUser({ id: u.id, ...patch }).unwrap(); }
    catch (e) { alert(e?.data?.error || 'Update failed'); }
  }
  async function delUser(u) {
    if (!confirm('Delete user "' + u.name + '"? Their products will also be deleted.')) return;
    try { await deleteAdminUser(u.id).unwrap(); }
    catch (e) { alert(e?.data?.error || 'Delete failed'); }
  }
  async function setOrderStatus(o, status) {
    try { await updateAdminOrder({ id: o.id, status }).unwrap(); }
    catch (e) { alert(e?.data?.error || 'Update failed'); }
  }

  async function submitInstruction(e) {
    e.preventDefault();
    setInstMsg(null);
    try {
      await addInstruction({ title: instTitle, body: instBody }).unwrap();
      setInstTitle(''); setInstBody('');
      setInstMsg({ ok: true, text: 'Instruction post ho gayi! Ab sellers ko nazar aayegi.' });
    } catch (err) {
      setInstMsg({ ok: false, text: err?.data?.error || 'Post nahi hui' });
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <h1>Admin Dashboard</h1>
        <p>Website manage karein - products, users, orders aur seller instructions</p>
      </div>

      <div className="tabs">
        <button className={'tab' + (tab === 'overview' ? ' active' : '')} onClick={() => setTab('overview')}>Overview</button>
        <button className={'tab' + (tab === 'products' ? ' active' : '')} onClick={() => setTab('products')}>Products ({products.length})</button>
        <button className={'tab' + (tab === 'users' ? ' active' : '')} onClick={() => setTab('users')}>Users ({users.length})</button>
        <button className={'tab' + (tab === 'orders' ? ' active' : '')} onClick={() => setTab('orders')}>Orders ({orders.length})</button>
        <button className={'tab' + (tab === 'instructions' ? ' active' : '')} onClick={() => setTab('instructions')}>Instructions ({instructions.length})</button>
      </div>

      {tab === 'overview' && stats && (
        <>
          <div className="stat-grid">
            <div className="stat-card"><div className="ico">U</div><div className="label">Total Users</div><div className="value">{stats.users}</div></div>
            <div className="stat-card"><div className="ico">S</div><div className="label">Sellers</div><div className="value">{stats.sellers}</div></div>
            <div className="stat-card"><div className="ico">P</div><div className="label">Products</div><div className="value">{stats.products}</div></div>
            <div className="stat-card"><div className="ico">O</div><div className="label">Orders</div><div className="value">{stats.orders}</div></div>
            <div className="stat-card"><div className="ico">R</div><div className="label">Revenue</div><div className="value">{formatPrice(stats.revenue)}</div></div>
          </div>
          <div className="panel">
            <h3 style={{ marginTop: 0 }}>Quick Guide</h3>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: 'var(--muted)', lineHeight: 1.9 }}>
              <li><b>Products tab:</b> kisi bhi seller ke product ko block/unblock ya delete karein.</li>
              <li><b>Users tab:</b> users ko seller/admin banaein ya banned accounts suspend karein.</li>
              <li><b>Orders tab:</b> customer orders ka status update karein (confirmed, shipped, delivered).</li>
              <li><b>Instructions tab:</b> sellers ke liye instructions post karein - unke dashboard par nazar aayengi.</li>
            </ul>
          </div>
        </>
      )}

      {tab === 'products' && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="prod-cell">
                      <img className="prod-thumb" src={p.image_url || '/images/products/placeholder.svg'} alt="" />
                      <Link href={'/products/' + p.id} style={{ fontWeight: 600 }}>{p.title}</Link>
                    </div>
                  </td>
                  <td>{p.seller_name}</td>
                  <td>{p.category_name}</td>
                  <td><b>{formatPrice(p.price)}</b></td>
                  <td><span className={'status-chip status-' + p.status}>{p.status}</span></td>
                  <td>
                    <div className="row-actions">
                      {p.status === 'active'
                        ? <button className="btn btn-outline btn-sm" onClick={() => setProductStatus(p, 'blocked')}>Block</button>
                        : <button className="btn btn-outline btn-sm" onClick={() => setProductStatus(p, 'active')}>Unblock</button>}
                      <button className="btn btn-danger btn-sm" onClick={() => delProduct(p)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.name}{u.id === user.id && <span className="muted"> (you)</span>}</td>
                  <td className="muted">{u.email}</td>
                  <td>
                    <select className="inline-select" value={u.role} disabled={u.id === user.id}
                      onChange={e => updateUser(u, { role: e.target.value })}>
                      <option value="customer">customer</option>
                      <option value="seller">seller</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td><span className={'status-chip status-' + u.status}>{u.status}</span></td>
                  <td className="muted">{formatDate(u.created_at)}</td>
                  <td>
                    <div className="row-actions">
                      {u.status === 'active'
                        ? <button className="btn btn-outline btn-sm" disabled={u.id === user.id} onClick={() => updateUser(u, { status: 'banned' })}>Ban</button>
                        : <button className="btn btn-outline btn-sm" onClick={() => updateUser(u, { status: 'active' })}>Unban</button>}
                      <button className="btn btn-danger btn-sm" disabled={u.id === user.id} onClick={() => delUser(u)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        orders.length === 0 ? (
          <div className="empty-state"><div className="big">No orders yet</div><p>Jab customer order place karega to yahan nazar aayega.</p></div>
        ) : orders.map(o => (
          <div className="order-card" key={o.id}>
            <div className="order-head">
              <span>Order <b>#{o.id ? o.id.slice(0, 8) : ''}</b></span>
              <span>Customer: <b>{o.customer_name}</b></span>
              <span>{formatDate(o.created_at)}</span>
              <span className={'status-chip status-' + o.status}>{o.status}</span>
              <span>Total: <b>{formatPrice(o.total)}</b></span>
              <select className="inline-select" value={o.status} onChange={e => setOrderStatus(o, e.target.value)}>
                <option value="pending">pending</option>
                <option value="confirmed">confirmed</option>
                <option value="shipped">shipped</option>
                <option value="delivered">delivered</option>
                <option value="cancelled">cancelled</option>
              </select>
            </div>
            {o.items.map((it, i) => (
              <div key={i} className="summary-row" style={{ borderBottom: '1px dashed var(--line)' }}>
                <span>{it.title} x {it.qty}</span>
                <b>{formatPrice(it.price * it.qty)}</b>
              </div>
            ))}
          </div>
        ))
      )}

      {tab === 'instructions' && (
        <div className="instructions-admin">
          <div className="panel" style={{ maxWidth: 640 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 17 }}>Sellers ko nayi instruction bhejein</h3>
            <form onSubmit={submitInstruction}>
              <div className="field">
                <label>Title *</label>
                <input placeholder="e.g. Product images zaroor lagayein" value={instTitle} onChange={e => setInstTitle(e.target.value)} required />
              </div>
              <div className="field">
                <label>Instruction detail</label>
                <textarea style={{ minHeight: 110 }} placeholder="Sellers ko kya karna hai - poori detail likhein..." value={instBody} onChange={e => setInstBody(e.target.value)} />
              </div>
              {instMsg && <div className={'alert ' + (instMsg.ok ? 'alert-success' : 'alert-error')}>{instMsg.text}</div>}
              <button className="btn btn-primary" disabled={savingInst}>{savingInst ? 'Posting...' : 'Post Instruction'}</button>
            </form>
          </div>

          <h3 style={{ margin: '26px 0 12px', fontSize: 17 }}>Posted Instructions ({instructions.length})</h3>
          {instructions.length === 0 ? (
            <div className="empty-state"><div className="big">No instructions yet</div><p>Upar wale form se pehli instruction post karein.</p></div>
          ) : instructions.map(i => (
            <div className="review-card" key={i.id}>
              <div className="review-head">
                <b>{i.title}</b>
                <span className="muted" style={{ fontSize: 12 }}>{formatDate(i.created_at)}</span>
                <button
                  className="btn btn-danger btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={async () => {
                    if (!confirm('Delete this instruction?')) return;
                    try { await deleteInstruction(i.id).unwrap(); } catch (err) { alert(err?.data?.error || 'Delete failed'); }
                  }}
                >Delete</button>
              </div>
              {i.body && <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.6 }}>{i.body}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useCart } from '@/components/CartProvider';
import { useAuth } from '@/components/AuthProvider';
import { formatPrice } from '@/lib/format';
import { useCreateOrderMutation } from '@/lib/apiSlice';

export default function CheckoutPage() {
  const { items, total, clear, ready } = useCart();
  const { user, loading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState(null);

  // RTK Query mutation - order place karta hai, My Orders cache auto-refresh
  const [createOrder, { isLoading: busy }] = useCreateOrderMutation();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  async function placeOrder() {
    setError('');
    try {
      const data = await createOrder({ items: items.map(x => ({ product_id: x.id, qty: x.qty })) }).unwrap();
      setPlaced(data.order);
      clear();
    } catch (err) { setError(err?.data?.error || 'Order place nahi hua'); }
  }

  if (placed) {
    return (
      <div className="container">
        <div className="panel" style={{ maxWidth: 560, margin: '60px auto', textAlign: 'center' }}>
          <div style={{ fontSize: 44, marginBottom: 8 }}>&#10004;</div>
          <h1 style={{ margin: '0 0 8px', fontSize: 24 }}>Order Placed Successfully!</h1>
          <p className="muted">Order ID: <b>{placed.id && placed.id.slice(0, 8)}</b> - Total: <b>{formatPrice(placed.total)}</b></p>
          <p className="muted" style={{ fontSize: 13.5 }}>Admin ne aapka order receive kar liya hai. Status "My Orders" mein dekh sakte hain.</p>
          <div className="flex" style={{ justifyContent: 'center', marginTop: 16 }}>
            <Link href="/orders" className="btn btn-primary">View My Orders</Link>
            <Link href="/products" className="btn btn-outline">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !ready) return <div className="spinner" />;
  if (!user) return null;

  if (user.role !== 'customer') {
    return (
      <div className="container">
        <div className="empty-state">
          <div className="big">Only customers can place orders</div>
          <p>Aap {user.role} account se logged in hain. Checkout ke liye customer account use karein.</p>
          <Link href="/products" className="btn btn-primary mt">Back to Shop</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-head">
        <h1>Checkout</h1>
        <p>Order confirm karne se pehle details check karein</p>
      </div>
      {items.length === 0 ? (
        <div className="empty-state">
          <div className="big">Cart is empty</div>
          <Link href="/products" className="btn btn-primary mt">Start Shopping</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="panel">
            <h3 style={{ margin: '0 0 14px', fontSize: 17 }}>Delivery Details</h3>
            <div className="field">
              <label>Receiver Name</label>
              <input value={user.name} readOnly />
            </div>
            <div className="field">
              <label>Contact Email</label>
              <input value={user.email} readOnly />
            </div>
            <div className="field">
              <label>Delivery Address</label>
              <textarea placeholder="House no, street, city..." />
              <div className="hint">Demo store - address record nahi hota, sirf flow dikhane ke liye.</div>
            </div>
            <div className="field">
              <label>Payment Method</label>
              <select defaultValue="cod">
                <option value="cod">Cash on Delivery</option>
                <option value="bank">Bank Transfer</option>
              </select>
            </div>
          </div>
          <div className="panel">
            <h3 style={{ margin: '0 0 14px', fontSize: 18 }}>Order Summary</h3>
            {items.map(it => (
              <div key={it.id} className="summary-row">
                <span className="muted">{it.title.slice(0, 22)}{it.title.length > 22 ? '...' : ''} x {it.qty}</span>
                <b>{formatPrice(it.price * it.qty)}</b>
              </div>
            ))}
            <div className="summary-row total"><span>Total</span><span>{formatPrice(total)}</span></div>
            {error && <div className="alert alert-error" style={{ marginTop: 12 }}>{error}</div>}
            <button className="btn btn-amber btn-block mt" onClick={placeOrder} disabled={busy}>
              {busy ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

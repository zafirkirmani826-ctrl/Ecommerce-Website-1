'use client';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { formatPrice } from '@/lib/format';

export default function CartPage() {
  const { items, total, setQty, remove, ready, clear } = useCart();

  if (!ready) return <div className="spinner" />;

  return (
    <div className="container">
      <div className="page-head">
        <h1>Shopping Cart</h1>
        <p>{items.length} item(s) in your cart</p>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <div className="big">Your cart is empty</div>
          <p>Shopping shuru karein - products add karein!</p>
          <Link href="/products" className="btn btn-primary mt">Start Shopping</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div>
            {items.map(it => (
              <div className="cart-item" key={it.id}>
                <img src={it.image_url || '/images/products/placeholder.svg'} alt={it.title} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link href={'/products/' + it.id} style={{ fontWeight: 600, display: 'block', marginBottom: 4 }}>{it.title}</Link>
                  <span className="muted" style={{ fontSize: 13 }}>{formatPrice(it.price)} each</span>
                </div>
                <div className="qty-box">
                  <button onClick={() => setQty(it.id, it.qty - 1)}>-</button>
                  <span>{it.qty}</span>
                  <button onClick={() => setQty(it.id, it.qty + 1)}>+</button>
                </div>
                <div style={{ width: 90, textAlign: 'right', fontWeight: 800 }}>{formatPrice(it.price * it.qty)}</div>
                <button className="btn btn-danger btn-sm" onClick={() => remove(it.id)}>Remove</button>
              </div>
            ))}
            <button className="btn btn-outline btn-sm" onClick={clear}>Clear Cart</button>
          </div>
          <div className="panel">
            <h3 style={{ margin: '0 0 14px', fontSize: 18 }}>Order Summary</h3>
            <div className="summary-row"><span>Items</span><b>{items.reduce((s, x) => s + x.qty, 0)}</b></div>
            <div className="summary-row"><span>Subtotal</span><b>{formatPrice(total)}</b></div>
            <div className="summary-row"><span>Delivery</span><b>Free</b></div>
            <div className="summary-row total"><span>Total</span><span>{formatPrice(total)}</span></div>
            <Link href="/checkout" className="btn btn-primary btn-block mt">Proceed to Checkout</Link>
            <Link href="/products" className="btn btn-outline btn-block mt" style={{ marginTop: 10 }}>Continue Shopping</Link>
          </div>
        </div>
      )}
    </div>
  );
}

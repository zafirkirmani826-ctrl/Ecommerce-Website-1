'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { formatPrice, formatDate } from '@/lib/format';
import { useGetMyOrdersQuery } from '@/lib/apiSlice';

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const isCustomer = !loading && user && user.role === 'customer';

  // RTK Query - mere orders, cache mein rehte hain
  const { data, isLoading: busy } = useGetMyOrdersQuery(undefined, { skip: !isCustomer });
  const orders = data?.orders || [];

  useEffect(() => {
    if (!loading && (!user || user.role !== 'customer')) router.replace('/login');
  }, [user, loading, router]);

  if (loading || !user || user.role !== 'customer') return <div className="spinner" />;

  return (
    <div className="container">
      <div className="page-head">
        <h1>My Orders</h1>
        <p>Aapke sab orders aur unka status</p>
      </div>
      {busy ? <div className="spinner" /> : orders.length === 0 ? (
        <div className="empty-state">
          <div className="big">No orders yet</div>
          <p>Pehla order place karein!</p>
          <Link href="/products" className="btn btn-primary mt">Start Shopping</Link>
        </div>
      ) : orders.map(o => (
        <div className="order-card" key={o.id}>
          <div className="order-head">
            <span>Order <b>#{o.id ? o.id.slice(0, 8) : ''}</b></span>
            <span>{formatDate(o.created_at)}</span>
            <span className={'status-chip status-' + o.status}>{o.status}</span>
            <span>Total: <b>{formatPrice(o.total)}</b></span>
          </div>
          {o.items.map((it, i) => (
            <div key={i} className="summary-row" style={{ borderBottom: '1px dashed var(--line)' }}>
              <span>{it.title} x {it.qty}</span>
              <b>{formatPrice(it.price * it.qty)}</b>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

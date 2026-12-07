'use client';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { useCart } from '@/components/CartProvider';
import { useAuth } from '@/components/AuthProvider';
import { formatPrice, formatDate } from '@/lib/format';
import {
  useGetProductQuery,
  useGetProductsQuery,
  useGetProductReviewsQuery,
  useAddReviewMutation,
  useDeleteReviewMutation,
} from '@/lib/apiSlice';

function Stars({ value, size }) {
  return (
    <span style={{ color: '#f59e0b', fontSize: size || 15, letterSpacing: 2 }}>
      {[1, 2, 3, 4, 5].map(n => (n <= value ? '★' : '☆')).join('')}
    </span>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { add } = useCart();
  const { user } = useAuth();

  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [added, setAdded] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState(null);

  // RTK Query - product + related + reviews
  const { data: prodData, error } = useGetProductQuery(id, { skip: !id });
  const product = prodData?.product || null;
  const { data: relData } = useGetProductsQuery(
    { category: product?.category_slug || undefined, limit: 4 },
    { skip: !product?.category_slug }
  );
  const related = (relData?.products || []).filter(p => p.id !== id);

  const { data: revData } = useGetProductReviewsQuery(id, { skip: !id });
  const reviews = revData?.reviews || [];
  const myReview = user ? reviews.find(r => r.customer_id === user.id) : null;

  const [addReview, { isLoading: savingReview }] = useAddReviewMutation();
  const [deleteReview] = useDeleteReviewMutation();

  useEffect(() => {
    if (!id) return;
    setQty(1); setAdded(false); setZoom(false); setReviewMsg(null);
  }, [id]);

  // Review form ko mere purane review se prefill karo
  useEffect(() => {
    if (myReview) { setRating(myReview.rating); setComment(myReview.comment || ''); }
  }, [myReview?.id]);

  function handleAdd() {
    if (!product) return;
    add(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  function handleBuyNow() {
    if (!product) return;
    add(product, qty);
    router.push('/checkout');
  }

  async function submitReview(e) {
    e.preventDefault();
    setReviewMsg(null);
    try {
      await addReview({ product_id: id, rating, comment }).unwrap();
      setReviewMsg({ ok: true, text: myReview ? 'Review update ho gaya! Shukriya.' : 'Review add ho gaya! Shukriya.' });
    } catch (err) {
      setReviewMsg({ ok: false, text: err?.data?.error || 'Review save nahi hua' });
    }
  }

  async function removeReview() {
    if (!myReview || !confirm('Apna review delete karein?')) return;
    try {
      await deleteReview(myReview.id).unwrap();
      setRating(5); setComment(''); setReviewMsg({ ok: true, text: 'Review delete ho gaya.' });
    } catch (err) {
      setReviewMsg({ ok: false, text: err?.data?.error || 'Delete nahi hua' });
    }
  }

  if (error) {
    return (
      <div className="container">
        <div className="empty-state">
          <div className="big">{error?.data?.error || 'Product not found'}</div>
          <Link href="/products" className="btn btn-primary mt">Back to shop</Link>
        </div>
      </div>
    );
  }
  if (!product) return <div className="spinner" />;

  const imgSrc = product.image_url || '/images/products/placeholder.svg';

  return (
    <div className="container">
      {zoom && (
        <div className="lightbox" onClick={() => setZoom(false)}>
          <button className="lightbox-close" aria-label="Close">&times;</button>
          <img src={imgSrc} alt={product.title} />
        </div>
      )}
      <div className="flex muted" style={{ fontSize: 13, marginTop: 18 }}>
        <Link href="/">Home</Link> / <Link href="/products">Products</Link>
        {product.category_slug && <><Link href={'/products?category=' + product.category_slug}>{product.category_name}</Link> /</>}
        <span>{product.title}</span>
      </div>

      <div className="detail-layout">
        <div className="detail-img" onClick={() => setZoom(true)} title="Click to view full size">
          <img src={imgSrc} alt={product.title} />
          <span className="zoom-hint">View full size</span>
        </div>
        <div className="detail-info">
          <span className="card-cat">{product.category_name}</span>
          <h1>{product.title}</h1>
          {product.rating_count > 0 && (
            <div style={{ marginBottom: 6 }}>
              <Stars value={Math.round(product.rating_avg)} />
              <span className="muted" style={{ fontSize: 13, marginLeft: 6 }}>
                {product.rating_avg} ({product.rating_count} review{product.rating_count > 1 ? 's' : ''})
              </span>
            </div>
          )}
          <div className="detail-price">{formatPrice(product.price)}</div>
          <div className="muted" style={{ fontSize: 14 }}>{product.stock > 0 ? `In stock: ${product.stock} available` : 'Out of stock'}</div>

          <div className="flex mt" style={{ gap: 14 }}>
            <div className="qty-box">
              <button onClick={() => setQty(Math.max(1, qty - 1))}>-</button>
              <span>{qty}</span>
              <button onClick={() => setQty(Math.min(Math.max(1, product.stock), qty + 1))}>+</button>
            </div>
            <button className="btn btn-primary" onClick={handleAdd}>{added ? 'Added to cart ✓' : 'Add to Cart'}</button>
            <button className="btn btn-amber" onClick={handleBuyNow}>Buy Now</button>
          </div>

          <ul className="meta-list">
            <li><span>Seller</span><b>{product.seller_name || 'Bazaarly'}</b></li>
            <li><span>Category</span><b>{product.category_name}</b></li>
            <li><span>Listed on</span><b>{new Date(product.created_at).toLocaleDateString('en-GB')}</b></li>
            <li><span>Status</span><b style={{ textTransform: 'capitalize' }}>{product.status}</b></li>
          </ul>

          <h3 style={{ margin: '18px 0 8px', fontSize: 17 }}>Description</h3>
          <p className="muted" style={{ fontSize: 14.5, margin: 0 }}>{product.description || 'No description provided.'}</p>
        </div>
      </div>

      {/* ---------- Reviews ---------- */}
      <section className="section" style={{ marginTop: 48 }}>
        <div className="section-head">
          <div>
            <h2>Reviews</h2>
            <div className="sub">
              {reviews.length > 0
                ? `Customers ne is product ko ${product.rating_avg || 0} / 5 rate kiya hai`
                : 'Is product ke liye abhi koi review nahi'}
            </div>
          </div>
        </div>

        <div className="reviews-layout">
          <div className="reviews-list">
            {reviews.length === 0 && (
              <div className="panel muted" style={{ padding: 22 }}>Pehla review aap likh sakte hain!</div>
            )}
            {reviews.map(r => (
              <div className="review-card" key={r.id}>
                <div className="review-head">
                  <b>{r.customer_name}</b>
                  <Stars value={r.rating} size={13} />
                  <span className="muted" style={{ fontSize: 12 }}>{formatDate(r.created_at)}</span>
                  {user && user.id === r.customer_id && (
                    <button className="btn btn-danger btn-sm" style={{ marginLeft: 'auto' }} onClick={removeReview}>Delete</button>
                  )}
                </div>
                {r.comment && <p style={{ margin: '6px 0 0', fontSize: 14, lineHeight: 1.6 }}>{r.comment}</p>}
              </div>
            ))}
          </div>

          <div className="panel review-form">
            {!user ? (
              <>
                <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>Review likhein</h3>
                <p className="muted" style={{ fontSize: 13.5 }}>Review likhne ke liye pehle <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>login</Link> karein (customer account).</p>
              </>
            ) : user.role !== 'customer' ? (
              <>
                <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>Review likhein</h3>
                <p className="muted" style={{ fontSize: 13.5 }}>Sirf customer account wale log review de sakte hain.</p>
              </>
            ) : (
              <form onSubmit={submitReview}>
                <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>{myReview ? 'Apna review update karein' : 'Review likhein'}</h3>
                <div className="field">
                  <label>Rating</label>
                  <div className="rating-picker">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button
                        type="button"
                        key={n}
                        className={'rate-star' + (n <= rating ? ' on' : '')}
                        onClick={() => setRating(n)}
                        aria-label={n + ' star'}
                      >★</button>
                    ))}
                    <span className="muted" style={{ fontSize: 13, marginLeft: 8 }}>{rating} / 5</span>
                  </div>
                </div>
                <div className="field">
                  <label>Comment</label>
                  <textarea
                    placeholder="Product ki quality, delivery, overall experience..."
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    maxLength={1000}
                  />
                </div>
                {reviewMsg && <div className={'alert ' + (reviewMsg.ok ? 'alert-success' : 'alert-error')}>{reviewMsg.text}</div>}
                <button className="btn btn-primary btn-block" disabled={savingReview}>
                  {savingReview ? 'Saving...' : myReview ? 'Update Review' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section" style={{ marginTop: 40 }}>
          <div className="section-head">
            <div><h2>Similar Products</h2><div className="sub">More from {product.category_name}</div></div>
          </div>
          <div className="grid-products">
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

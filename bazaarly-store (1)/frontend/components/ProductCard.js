'use client';
import Link from 'next/link';
import { formatPrice } from '@/lib/format';

export default function ProductCard({ product }) {
  const img = product.image_url || '/images/products/placeholder.svg';
  const rating = product.rating_count > 0 ? product.rating_avg : null;
  return (
    <Link href={'/products/' + product.id} className="card">
      {product.status && product.status !== 'active' && (
        <span className="badge-status badge-blocked">{product.status}</span>
      )}
      <img src={img} alt={product.title} className="card-img" />
      <div className="card-body">
        <div className="card-cat">{product.category_name || 'Product'}</div>
        <h3 className="card-title">{product.title}</h3>
        {rating && (
          <div className="card-rating">★ {rating} <span>({product.rating_count} review{product.rating_count > 1 ? 's' : ''})</span></div>
        )}
        <div className="card-foot">
          <span className="price">{formatPrice(product.price)}</span>
          <span className="muted" style={{ fontSize: 12 }}>In stock: {product.stock}</span>
        </div>
        {product.seller_name && <div className="card-seller">Sold by {product.seller_name}</div>}
      </div>
    </Link>
  );
}

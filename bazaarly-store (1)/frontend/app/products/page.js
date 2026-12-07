'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import ProductCard from '@/components/ProductCard';
import { useQuery } from '@/lib/useQuery';
import { useGetProductsQuery } from '@/lib/apiSlice';

const CATS = [
  { name: 'All', slug: '' },
  { name: 'Clothes', slug: 'clothes' },
  { name: 'Shoes', slug: 'shoes' },
  { name: 'Watches', slug: 'watches' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Bags', slug: 'bags' },
];

export default function ProductsPage() {
  const qs = useQuery();
  const category = qs.category || '';
  const q = qs.q || '';
  const [sort, setSort] = useState('new');

  useEffect(() => { setSort(qs.sort || 'new'); }, [qs.sort]);

  // RTK Query - category/q/sort change par khud refetch (params object cache key hai)
  const { data, isFetching } = useGetProductsQuery({ category: category || undefined, q: q || undefined, sort });
  const products = data?.products || [];
  const loading = isFetching;

  const activeCat = CATS.find(c => c.slug === category);

  return (
    <div className="container">
      <div className="page-head">
        <h1>{q ? `Search: "${q}"` : activeCat && activeCat.slug ? activeCat.name : 'All Products'}</h1>
        <p>{loading ? 'Loading...' : `${products.length} product(s) found`}</p>
      </div>

      <div className="cat-strip">
        {CATS.map(c => (
          <Link
            key={c.slug}
            href={c.slug ? '/products?category=' + c.slug : '/products'}
            className={'cat-chip' + (c.slug === category || (!c.slug && !category) ? ' active' : '')}
          >
            <span className="cat-dot" /> {c.name}
          </Link>
        ))}
        <span style={{ flex: 1 }} />
        <select className="inline-select" style={{ padding: '9px 14px', fontSize: 14 }} value={sort} onChange={e => setSort(e.target.value)}>
          <option value="new">Newest first</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : products.length === 0 ? (
        <div className="empty-state">
          <div className="big">No products found</div>
          <p>Dusri category ya search try karein.</p>
          <Link href="/products" className="btn btn-primary mt">View All Products</Link>
        </div>
      ) : (
        <div className="grid-products">
          {products.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}

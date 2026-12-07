'use client';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { useGetProductsQuery } from '@/lib/apiSlice';

const CATS = [
  { name: 'Clothes', slug: 'clothes' },
  { name: 'Shoes', slug: 'shoes' },
  { name: 'Watches', slug: 'watches' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Bags', slug: 'bags' },
];

export default function HomePage() {
  // RTK Query hooks - same params = shared cache, ek hi network call
  const { data: latestData, isLoading } = useGetProductsQuery({ limit: 8 });
  const { data: allData } = useGetProductsQuery({});

  const latest = latestData?.products || [];
  const all = allData?.products || [];
  const counts = { products: all.length, sellers: new Set(all.map(p => p.seller_name)).size };
  const byCat = Object.fromEntries(CATS.map(c => [c.slug, all.filter(p => p.category_slug === c.slug).slice(0, 4)]));

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <span className="hero-kicker">MULTI-VENDOR STORE</span>
            <h1>Shop Everything,<br /><span>From Trusted Sellers</span></h1>
            <p>
              Clothes, shoes, watches aur bohat kuch. Sellers apne products add karte hain,
              admin website manage karta hai, aur aap ghar baithe shopping karte hain.
            </p>
            <div className="flex">
              <Link href="/products" className="btn btn-amber">Shop Now</Link>
              <Link href="/signup" className="btn btn-outline" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)', background: 'rgba(255,255,255,.06)' }}>Become a Seller</Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><b>{counts.products}+</b><span>Products listed</span></div>
              <div className="hero-stat"><b>{Math.max(counts.sellers, 2)}+</b><span>Active sellers</span></div>
              <div className="hero-stat"><b>{CATS.length}</b><span>Categories</span></div>
            </div>
          </div>
          <div className="hero-cards">
            <div className="hero-mini"><b>Latest</b><span>Fresh arrivals from every seller</span></div>
            <div className="hero-mini"><b>Clothes</b><span>Kurtas, hoodies, jackets</span></div>
            <div className="hero-mini"><b>Shoes</b><span>Sneakers, loafers, chappal</span></div>
            <div className="hero-mini"><b>Watches</b><span>Smart &amp; classic styles</span></div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="cat-strip">
          <Link href="/products" className="cat-chip active"><span className="cat-dot" /> All Products</Link>
          {CATS.map(c => (
            <Link key={c.slug} href={'/products?category=' + c.slug} className="cat-chip"><span className="cat-dot" /> {c.name}</Link>
          ))}
        </div>

        <section className="section">
          <div className="section-head">
            <div>
              <h2>Latest Products</h2>
              <div className="sub">Just added by our sellers</div>
            </div>
            <Link href="/products" className="link-more">View all →</Link>
          </div>
          {isLoading ? <div className="spinner" /> : (
            <div className="grid-products">
              {latest.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </section>

        {CATS.slice(0, 3).map(c => byCat[c.slug] && byCat[c.slug].length > 0 && (
          <section className="section" key={c.slug}>
            <div className="section-head">
              <div>
                <h2>Latest {c.name}</h2>
                <div className="sub">Top picks in {c.name.toLowerCase()}</div>
              </div>
              <Link href={'/products?category=' + c.slug} className="link-more">View all →</Link>
            </div>
            <div className="grid-products">
              {byCat[c.slug].map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        ))}

        <section className="section">
          <div className="section-head">
            <div>
              <h2>Electronics &amp; Bags</h2>
              <div className="sub">More to explore</div>
            </div>
          </div>
          <div className="grid-products">
            {(byCat.electronics || []).concat(byCat.bags || []).map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      </div>
    </>
  );
}

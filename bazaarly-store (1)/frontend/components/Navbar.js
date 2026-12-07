'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from './AuthProvider';
import { useCart } from './CartProvider';
import { useQuery } from '@/lib/useQuery';
import { useGetCategoriesQuery, useGetHealthQuery } from '@/lib/apiSlice';

const STATIC_CATS = [
  { name: 'Clothes', slug: 'clothes' },
  { name: 'Shoes', slug: 'shoes' },
  { name: 'Watches', slug: 'watches' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Bags', slug: 'bags' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState('');
  const qs = useQuery();
  const activeCat = qs.category || '';

  const { data: catData } = useGetCategoriesQuery();
  const cats = (catData?.categories && catData.categories.length ? catData.categories : STATIC_CATS);
  const { data: health } = useGetHealthQuery();
  const mode = health?.mode || null;

  function submitSearch(e) {
    e.preventDefault();
    router.push('/products?q=' + encodeURIComponent(q));
  }

  function handleLogout() {
    logout();
    router.push('/');
  }

  return (
    <>
      <div className="topbar">
        <div className="container">
          <span><b>Bazaarly</b> - Online Shopping Store</span>
          {mode === 'supabase'
            ? <span className="pill-demo pill-live">LIVE: Supabase connected</span>
            : <span className="pill-demo">Demo Mode: sample data | Supabase keys .env mein add karein</span>}
        </div>
      </div>
      <nav className="navbar">
        {/* Row 1: logo + search + cart + account (never stacks) */}
        <div className="container navbar-main">
          <Link href="/" className="logo"><span className="logo-mark">B</span> Bazaarly</Link>
          <form className="search-form" onSubmit={submitSearch}>
            <input placeholder="Search products..." value={q} onChange={e => setQ(e.target.value)} />
            <button type="submit">Search</button>
          </form>
          <div className="nav-auth">
            <Link href="/cart" className="cart-link">Cart{count > 0 && <span className="cart-badge">{count}</span>}</Link>
            {user ? (
              <>
                <span className={'role-chip role-' + user.role}>{user.role}</span>
                <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Logout<span className="logout-name"> ({user.name.split(' ')[0]})</span>
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-primary btn-sm">Sign In</Link>
                <Link href="/signup" className="btn btn-outline btn-sm">Sign Up</Link>
              </>
            )}
          </div>
        </div>
        {/* Row 2: all menu links in ONE horizontal line (scrolls on small screens, never stacks) */}
        <div className="navbar-sub">
          <div className="container">
            <div className="nav-links">
              <Link href="/" className={'nav-link' + (pathname === '/' ? ' active' : '')}>Home</Link>
              <Link href="/products" className={'nav-link' + (pathname === '/products' && !activeCat ? ' active' : '')}>All Products</Link>
              {cats.slice(0, 5).map(c => (
                <Link key={c.slug} href={'/products?category=' + c.slug} className={'nav-link' + (pathname === '/products' && activeCat === c.slug ? ' active' : '')}>{c.name}</Link>
              ))}
              {user && user.role === 'seller' && <Link href="/seller" className="nav-link nav-dash">Seller Dashboard</Link>}
              {user && user.role === 'admin' && <Link href="/admin" className="nav-link nav-dash">Admin Dashboard</Link>}
              {user && user.role === 'customer' && <Link href="/orders" className="nav-link nav-dash">My Orders</Link>}
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}

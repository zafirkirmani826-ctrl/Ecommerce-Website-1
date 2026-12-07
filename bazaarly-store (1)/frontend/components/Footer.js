'use client';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h4>Bazaarly</h4>
            <p style={{ margin: 0, maxWidth: 320 }}>
              Multi-vendor online shopping store - sellers list their products,
              admin manages the website, and customers shop from home with cash on delivery.
            </p>
          </div>
          <div>
            <h4>Shop</h4>
            <Link href="/products">All Products</Link>
            <Link href="/products?category=clothes">Clothes</Link>
            <Link href="/products?category=shoes">Shoes</Link>
            <Link href="/products?category=watches">Watches</Link>
          </div>
          <div>
            <h4>Account</h4>
            <Link href="/login">Sign In</Link>
            <Link href="/signup">Create Account</Link>
            <Link href="/forgot-password">Forgot Password</Link>
            <Link href="/cart">My Cart</Link>
          </div>
          <div>
            <h4>Roles</h4>
            <span>Customer: shop &amp; order</span>
            <span>Seller: add products</span>
            <span>Admin: manage website</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Bazaarly - Next.js + Express + Supabase</span>
          <span>Demo store for learning purposes</span>
        </div>
      </div>
    </footer>
  );
}

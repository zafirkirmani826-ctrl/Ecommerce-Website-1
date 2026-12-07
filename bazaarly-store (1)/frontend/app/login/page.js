'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@shop.com', password: 'Admin@123' },
  { label: 'Seller 1', email: 'ali@shop.com', password: 'Seller@123' },
  { label: 'Seller 2', email: 'sana@shop.com', password: 'Seller@123' },
  { label: 'Customer', email: 'customer@shop.com', password: 'Customer@123' },
];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin') router.push('/admin');
      else if (user.role === 'seller') router.push('/seller');
      else router.push('/');
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="container auth-wrap">
      <div className="auth-logo">
        <div className="logo-mark">B</div>
        <h1 style={{ margin: 0, fontSize: 26 }}>Welcome Back</h1>
        <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>Sign in to your account to continue</p>
      </div>
      <div className="panel">
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="field">
            <label>Email Address</label>
            <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <Link href="/forgot-password" style={{ color: 'var(--primary)', fontSize: 13, fontWeight: 600 }}>Forgot Password?</Link>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in...' : 'Sign In'}</button>
        </form>
        <p style={{ textAlign: 'center', fontSize: 13.5, marginBottom: 0 }}>
          New to Bazaarly? <Link href="/signup" style={{ color: 'var(--primary)', fontWeight: 700 }}>Create an account</Link>
        </p>
        <div className="demo-accounts">
          <p>DEMO ACCOUNTS (one click fill):</p>
          <div className="demo-btns">
            {DEMO_ACCOUNTS.map(a => (
              <button key={a.email} type="button" className="demo-btn"
                onClick={() => { setEmail(a.email); setPassword(a.password); }}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

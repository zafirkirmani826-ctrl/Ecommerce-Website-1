'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const user = await signup(form);
      if (user.role === 'seller') router.push('/seller');
      else router.push('/');
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  }

  return (
    <div className="container auth-wrap">
      <div className="auth-logo">
        <div className="logo-mark">B</div>
        <h1 style={{ margin: 0, fontSize: 26 }}>Create Account</h1>
        <p style={{ margin: '6px 0 0', fontSize: 14 }} className="muted">Customer ban kar shop karein ya seller ban kar products bechein</p>
      </div>
      <div className="panel">
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="field">
            <label>Full Name / Shop Name</label>
            <input placeholder="e.g. Ali Traders" value={form.name} onChange={e => set('name', e.target.value)} required />
          </div>
          <div className="field">
            <label>Email Address</label>
            <input type="email" placeholder="you@example.com" value={form.email} onChange={e => set('email', e.target.value)} required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" placeholder="At least 6 characters" value={form.password} onChange={e => set('password', e.target.value)} required minLength={6} />
          </div>
          <div className="field">
            <label>I want to join as</label>
            <div className="role-picker">
              <label className={'role-option' + (form.role === 'customer' ? ' selected' : '')}>
                <input type="radio" name="role" checked={form.role === 'customer'} onChange={() => set('role', 'customer')} />
                <span><b>Customer</b><span>Shop and place orders</span></span>
              </label>
              <label className={'role-option' + (form.role === 'seller' ? ' selected' : '')}>
                <input type="radio" name="role" checked={form.role === 'seller'} onChange={() => set('role', 'seller')} />
                <span><b>Seller</b><span>List products for sale</span></span>
              </label>
            </div>
            <div className="hint">Admin accounts are created by the store owner only.</div>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating...' : 'Sign Up'}</button>
        </form>
        <p style={{ textAlign: 'center', fontSize: 13.5, marginBottom: 0 }}>
          Already have an account? <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}

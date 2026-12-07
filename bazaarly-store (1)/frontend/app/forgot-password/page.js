'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useForgotPasswordMutation } from '@/lib/apiSlice';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // RTK Query mutation
  const [forgotPassword, { isLoading: busy }] = useForgotPasswordMutation();

  async function submit(e) {
    e.preventDefault();
    setError(''); setResult(null);
    try {
      const data = await forgotPassword({ email }).unwrap();
      setResult(data);
    } catch (err) { setError(err?.data?.error || 'Something went wrong'); }
  }

  return (
    <div className="container auth-wrap">
      <div className="auth-logo">
        <div className="logo-mark">B</div>
        <h1 style={{ margin: 0, fontSize: 26 }}>Forgot Password</h1>
        <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>Apna email likhein, hum reset link generate karenge</p>
      </div>
      <div className="panel">
        {error && <div className="alert alert-error">{error}</div>}
        {result && (
          <div className="alert alert-success">
            {result.message}
            {result.reset_url && (
              <div className="mt">
                <Link href={result.reset_url} className="btn btn-primary btn-sm">Open Reset Link</Link>
              </div>
            )}
          </div>
        )}
        <form onSubmit={submit}>
          <div className="field">
            <label>Email Address</label>
            <input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Generating...' : 'Generate Reset Link'}</button>
        </form>
        <p style={{ textAlign: 'center', fontSize: 13.5, marginBottom: 0 }}>
          <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}

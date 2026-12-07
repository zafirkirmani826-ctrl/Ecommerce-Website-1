'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useResetPasswordMutation } from '@/lib/apiSlice';
import { useQuery } from '@/lib/useQuery';

export default function ResetPasswordPage() {
  const qs = useQuery();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);

  // RTK Query mutation
  const [resetPassword, { isLoading: busy }] = useResetPasswordMutation();

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match'); return; }
    try {
      await resetPassword({ token: qs.token, password }).unwrap();
      setOk(true);
      setTimeout(() => router.push('/login'), 1500);
    } catch (err) { setError(err?.data?.error || 'Something went wrong'); }
  }

  return (
    <div className="container auth-wrap">
      <div className="auth-logo">
        <div className="logo-mark">B</div>
        <h1 style={{ margin: 0, fontSize: 26 }}>Set New Password</h1>
        <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>Naya password choose karein</p>
      </div>
      <div className="panel">
        {!qs.token && <div className="alert alert-error">Reset link is missing. Please use the link from the forgot-password page.</div>}
        {ok && <div className="alert alert-success">Password updated! Redirecting to login...</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="field">
            <label>New Password</label>
            <input type="password" placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
          </div>
          <div className="field">
            <label>Confirm Password</label>
            <input type="password" placeholder="Re-enter password" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={6} />
          </div>
          <button className="btn btn-primary btn-block" disabled={busy || !qs.token || ok}>{busy ? 'Saving...' : 'Update Password'}</button>
        </form>
        <p style={{ textAlign: 'center', fontSize: 13.5, marginBottom: 0 }}>
          <Link href="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}

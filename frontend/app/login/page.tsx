'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, User } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter(); const [email, setEmail] = useState('demo@spaceverse.local'); const [password, setPassword] = useState('password'); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setLoading(true); setError(''); try { await api<{ user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); router.push('/dashboard'); } catch (err) { setError(err instanceof Error ? err.message : 'Could not sign in'); } finally { setLoading(false); } }
  return <main className="auth-shell"><Link className="brand auth-brand" href="/"><span className="brand-mark"><i/><i/><i/></span>SPACEVERSE</Link><section className="auth-card"><div className="eyebrow">WELCOME BACK</div><h1>Make space<br/><em>for your day.</em></h1><p>Sign in to reserve a room, select a seat, and keep your workspace in sync.</p><form onSubmit={submit}><label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><label>Password<input type="password" value={password} onChange={event => setPassword(event.target.value)} required /></label>{error && <div className="error-box">{error}</div>}<button className="button primary full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button></form><div className="demo-note">Demo account: <b>demo@spaceverse.local</b> / <b>password</b></div><Link className="back-link" href="/">← Back to SpaceVerse</Link></section></main>;
}

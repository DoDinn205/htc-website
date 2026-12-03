'use client';

import { useState } from 'react';
import { api } from '@/lib/admin-api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
      window.location.href = '/admin/pages';
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Đăng nhập thất bại');
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <form className="card stack" onSubmit={submit}>
        <div>
          <h1>HTC Admin</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>Đăng nhập để quản trị nội dung website</p>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="text" inputMode="email" autoComplete="username" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Mật khẩu</label>
          <input id="password" type="password" autoComplete="current-password" required
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div className="alert err" role="alert">{error}</div>}
        <button className="btn primary" disabled={busy} style={{ justifyContent: 'center' }}>
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </main>
  );
}

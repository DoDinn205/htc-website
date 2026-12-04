'use client';

import { useState } from 'react';
import { contactUi } from '@/lib/content-api';
import type { Locale } from '@/lib/i18n';

// Gửi qua /backend (rewrite của Next.js tới API) nên cùng origin, không cần CORS.
export function ContactForm({ locale }: { locale: Locale }) {
  const ui = contactUi[locale];
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();

    setState('sending');
    setError('');

    try {
      const response = await fetch('/backend/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: text('fullName'),
          email: text('email'),
          ...(text('phone') ? { phone: text('phone') } : {}),
          ...(text('subject') ? { subject: text('subject') } : {}),
          message: text('message'),
          locale,
          website: text('website'),
        }),
      });

      if (response.status === 429) throw new Error(ui.tooMany);

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;
        throw new Error(typeof message === 'string' && message ? message : ui.errorGeneric);
      }

      setState('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : ui.errorGeneric);
      setState('idle');
    }
  }

  if (state === 'done') {
    return <p className="form-success" role="status">{ui.success}</p>;
  }

  return (
    <form className="contact-form" onSubmit={submit} noValidate={false}>
      <div className="form-row">
        <label className="form-field">
          <span>{ui.fullName} *</span>
          <input name="fullName" type="text" required minLength={2} maxLength={120} autoComplete="name" />
        </label>
        <label className="form-field">
          <span>{ui.email} *</span>
          <input name="email" type="email" required maxLength={255} autoComplete="email" />
        </label>
      </div>
      <div className="form-row">
        <label className="form-field">
          <span>{ui.phone} <small>{ui.optional}</small></span>
          <input name="phone" type="tel" maxLength={30} autoComplete="tel" />
        </label>
        <label className="form-field">
          <span>{ui.subject} <small>{ui.optional}</small></span>
          <input name="subject" type="text" maxLength={200} />
        </label>
      </div>
      <label className="form-field">
        <span>{ui.message} *</span>
        <textarea name="message" required minLength={10} maxLength={5000} rows={6} />
      </label>

      {/* Ô ẩn chống bot: người dùng thật không thấy và không điền */}
      <div className="form-trap" aria-hidden="true">
        <label>Website <input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <button className="btn btn--primary" disabled={state === 'sending'}>
        {state === 'sending' ? ui.sending : ui.send}
      </button>
    </form>
  );
}

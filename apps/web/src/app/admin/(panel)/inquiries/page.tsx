'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/admin-api';

type Inquiry = {
  id: string; fullName: string; email: string; phone: string | null; subject: string | null; message: string;
  locale: string; status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'ARCHIVED'; adminNote: string | null; createdAt: string;
};

const STATUS: Record<string, string> = { NEW: 'Mới', IN_PROGRESS: 'Đang xử lý', RESOLVED: 'Đã xử lý', ARCHIVED: 'Lưu trữ' };

export default function InquiriesPage() {
  const [items, setItems] = useState<Inquiry[] | null>(null);
  const [newCount, setNewCount] = useState(0);
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    const params = new URLSearchParams({ limit: '100' });
    if (status) params.set('status', status);
    api<{ items: Inquiry[]; newCount: number }>(`/inquiries?${params}`)
      .then((d) => { setItems(d.items); setNewCount(d.newCount); })
      .catch((e) => setError(e.message));
  }, [status]);

  useEffect(load, [load]);

  async function patch(id: string, body: Record<string, unknown>) {
    try { await api(`/inquiries/${id}`, { method: 'PATCH', body }); load(); } catch (e) { setError(e instanceof Error ? e.message : 'Không lưu được'); }
  }

  async function remove(id: string) {
    if (!confirm('Xóa hẳn liên hệ này?')) return;
    try { await api(`/inquiries/${id}`, { method: 'DELETE' }); load(); } catch (e) { setError(e instanceof Error ? e.message : 'Không xóa được'); }
  }

  return (
    <>
      <div className="head">
        <h1>Liên hệ {newCount > 0 && <span className="badge warn">{newCount} mới</span>}</h1>
        <select className="input" style={{ width: 'auto' }} aria-label="Lọc trạng thái" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {error && <div className="alert err">{error}</div>}

      <div className="stack">
        {items?.map((item) => (
          <article className="card" key={item.id}>
            <div className="sec-head" onClick={() => setOpen(open === item.id ? null : item.id)}>
              <span aria-hidden>{open === item.id ? '▾' : '▸'}</span>
              <span className="grow">
                {item.fullName} <span className="muted" style={{ fontWeight: 400 }}>· {item.subject || item.message.slice(0, 60)}</span>
              </span>
              <span className={`badge ${item.status === 'NEW' ? 'warn' : item.status === 'RESOLVED' ? 'ok' : ''}`}>{STATUS[item.status]}</span>
              <span className="muted">{new Date(item.createdAt).toLocaleString('vi-VN')}</span>
            </div>
            {open === item.id && (
              <div className="sec-body">
                <div className="row" style={{ paddingTop: 12 }}>
                  <a href={`mailto:${item.email}`}>{item.email}</a>
                  {item.phone && <a href={`tel:${item.phone}`}>{item.phone}</a>}
                  <span className="muted">Ngôn ngữ: {item.locale.toUpperCase()}</span>
                </div>
                <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{item.message}</p>
                <div className="field">
                  <label htmlFor={`note-${item.id}`}>Ghi chú nội bộ</label>
                  <textarea id={`note-${item.id}`} defaultValue={item.adminNote ?? ''}
                    onBlur={(e) => { if (e.target.value !== (item.adminNote ?? '')) patch(item.id, { adminNote: e.target.value }); }} />
                </div>
                <div className="row">
                  {(['NEW', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'] as const).filter((s) => s !== item.status).map((s) => (
                    <button key={s} className="btn sm" onClick={() => patch(item.id, { status: s })}>Chuyển: {STATUS[s]}</button>
                  ))}
                  <button className="btn sm danger" onClick={() => remove(item.id)}>Xóa</button>
                </div>
              </div>
            )}
          </article>
        ))}
        {items?.length === 0 && <p className="muted">Chưa có liên hệ nào.</p>}
        {!items && !error && <p className="muted">Đang tải…</p>}
      </div>
    </>
  );
}

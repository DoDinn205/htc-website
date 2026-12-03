'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, type PageListItem } from '@/lib/admin-api';

type PageResult = { items: PageListItem[] };

const STATUS: Record<string, string> = { DRAFT: 'Nháp', PUBLISHED: 'Đã xuất bản', ARCHIVED: 'Lưu trữ' };

function slugify(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export default function PagesList() {
  const [items, setItems] = useState<PageListItem[] | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    api<PageResult>('/pages?limit=100')
      .then((data) => setItems(data.items))
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  return (
    <>
      <div className="head">
        <h1>Trang</h1>
        <button className="btn primary" onClick={() => setOpen(true)}>+ Tạo trang</button>
      </div>

      {error && <div className="alert err">{error}</div>}
      {open && <CreateForm onCancel={() => setOpen(false)} />}

      <div className="card" style={{ marginTop: 14, overflowX: 'auto' }}>
        <table className="list">
          <thead>
            <tr><th>Tiêu đề (VI)</th><th>Đường dẫn</th><th>Trạng thái</th><th>Cập nhật</th><th /></tr>
          </thead>
          <tbody>
            {items?.map((page) => {
              const vi = page.translations.find((t) => t.locale === 'vi');
              const en = page.translations.find((t) => t.locale === 'en');
              return (
                <tr key={page.id}>
                  <td>
                    <Link href={`/admin/pages/${page.id}`} style={{ fontWeight: 600 }}>
                      {vi?.title ?? en?.title ?? '(chưa có tiêu đề)'}
                    </Link>
                    {page.isHomePage && <span className="badge" style={{ marginLeft: 8 }}>Trang chủ</span>}
                  </td>
                  <td className="muted">
                    {page.isHomePage ? '/' : `/${vi?.slug ?? '—'}`}
                    {en && !page.isHomePage ? ` · /en/${en.slug}` : ''}
                  </td>
                  <td>
                    <span className={`badge ${page.status === 'PUBLISHED' ? 'ok' : ''}`}>{STATUS[page.status]}</span>
                    {page.hasDraftChanges && page.status === 'PUBLISHED' && (
                      <span className="badge warn" style={{ marginLeft: 6 }}>Có thay đổi chưa xuất bản</span>
                    )}
                  </td>
                  <td className="muted">{new Date(page.updatedAt).toLocaleString('vi-VN')}</td>
                  <td><Link className="btn sm" href={`/admin/pages/${page.id}`}>Sửa</Link></td>
                </tr>
              );
            })}
            {items?.length === 0 && (
              <tr><td colSpan={5} className="muted">Chưa có trang nào.</td></tr>
            )}
            {!items && !error && <tr><td colSpan={5} className="muted">Đang tải…</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function CreateForm({ onCancel }: { onCancel: () => void }) {
  const [viTitle, setViTitle] = useState('');
  const [viSlug, setViSlug] = useState('');
  const [enTitle, setEnTitle] = useState('');
  const [enSlug, setEnSlug] = useState('');
  const [touched, setTouched] = useState({ vi: false, en: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');

    const translations = [{ locale: 'vi', title: viTitle.trim(), slug: viSlug }];
    if (enTitle.trim() && enSlug) translations.push({ locale: 'en', title: enTitle.trim(), slug: enSlug });

    try {
      const page = await api<{ id: string }>('/pages', { method: 'POST', body: { translations } });
      window.location.href = `/admin/pages/${page.id}`;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tạo được trang');
      setBusy(false);
    }
  }

  return (
    <form className="card pad stack" onSubmit={submit} style={{ marginTop: 14 }}>
      <h2>Tạo trang mới</h2>
      <div className="row" style={{ alignItems: 'start' }}>
        <div className="field" style={{ flex: 1, minWidth: 220 }}>
          <label htmlFor="vt">Tiêu đề (VI) <span className="req">*</span></label>
          <input id="vt" type="text" required value={viTitle}
            onChange={(e) => { setViTitle(e.target.value); if (!touched.vi) setViSlug(slugify(e.target.value)); }} />
          <label htmlFor="vs">Slug (VI)</label>
          <input id="vs" type="text" required value={viSlug}
            onChange={(e) => { setTouched({ ...touched, vi: true }); setViSlug(e.target.value); }} />
        </div>
        <div className="field" style={{ flex: 1, minWidth: 220 }}>
          <label htmlFor="et">Tiêu đề (EN) — tuỳ chọn</label>
          <input id="et" type="text" value={enTitle}
            onChange={(e) => { setEnTitle(e.target.value); if (!touched.en) setEnSlug(slugify(e.target.value)); }} />
          <label htmlFor="es">Slug (EN)</label>
          <input id="es" type="text" value={enSlug}
            onChange={(e) => { setTouched({ ...touched, en: true }); setEnSlug(e.target.value); }} />
        </div>
      </div>
      {error && <div className="alert err" role="alert">{error}</div>}
      <div className="row">
        <button className="btn primary" disabled={busy}>{busy ? 'Đang tạo…' : 'Tạo trang'}</button>
        <button type="button" className="btn" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  );
}

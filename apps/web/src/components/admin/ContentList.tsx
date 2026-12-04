'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, type Locale } from '@/lib/admin-api';

const STATUS: Record<string, string> = { DRAFT: 'Nháp', PUBLISHED: 'Đã xuất bản', ARCHIVED: 'Lưu trữ' };

type Item = { id: string; status: string; translations: ({ locale: Locale } & Record<string, unknown>)[]; [key: string]: unknown };

export type ListConfig = {
  title: string;
  endpoint: string;
  basePath: string;
  addLabel: string;
  titleKey: string;
  /** Dòng phụ dưới tiêu đề */
  sub?: (item: Item) => string;
  empty: string;
};

export function ContentList({ config }: { config: ListConfig }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ limit: '100' });
      if (search.trim()) params.set('search', search.trim());
      api<{ items: Item[] }>(`${config.endpoint}?${params}`).then((d) => setItems(d.items)).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [search, config.endpoint]);

  return (
    <>
      <div className="head">
        <h1>{config.title}</h1>
        <Link className="btn primary" href={`${config.basePath}/new`}>{config.addLabel}</Link>
      </div>
      <input className="input" style={{ maxWidth: 320, marginBottom: 14 }} type="text" placeholder="Tìm theo tiêu đề hoặc slug…"
        aria-label="Tìm kiếm" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <div className="alert err">{error}</div>}

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="list">
          <thead><tr><th>Tiêu đề (VI)</th><th>Trạng thái</th><th>Ngôn ngữ</th><th /></tr></thead>
          <tbody>
            {items?.map((item) => {
              const vi = item.translations.find((t) => t.locale === 'vi');
              const any = vi ?? item.translations[0];
              return (
                <tr key={item.id}>
                  <td>
                    <Link href={`${config.basePath}/${item.id}`} style={{ fontWeight: 600 }}>{(any?.[config.titleKey] as string) ?? '(chưa có tiêu đề)'}</Link>
                    {config.sub && <div className="hint">{config.sub(item)}</div>}
                  </td>
                  <td><span className={`badge ${item.status === 'PUBLISHED' ? 'ok' : ''}`}>{STATUS[item.status]}</span></td>
                  <td className="muted">{item.translations.map((t) => t.locale.toUpperCase()).join(' · ')}</td>
                  <td><Link className="btn sm" href={`${config.basePath}/${item.id}`}>Sửa</Link></td>
                </tr>
              );
            })}
            {items?.length === 0 && <tr><td colSpan={4} className="muted">{config.empty}</td></tr>}
            {!items && !error && <tr><td colSpan={4} className="muted">Đang tải…</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

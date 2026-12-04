'use client';

import { useCallback, useEffect, useState } from 'react';
import { LOCALES, api, type Locale, type PageListItem } from '@/lib/admin-api';
import { navItems } from '@/lib/i18n';

type Item = { locale: Locale; label: string; url: string; isVisible: boolean };
type Location = 'header' | 'footer';

const LOCATIONS: { value: Location; label: string }[] = [
  { value: 'header', label: 'Menu chính (đầu trang)' },
  { value: 'footer', label: 'Menu chân trang' },
];

export default function MenusPage() {
  const [location, setLocation] = useState<Location>('header');
  const [locale, setLocale] = useState<Locale>('vi');
  const [items, setItems] = useState<Item[] | null>(null);
  const [pages, setPages] = useState<PageListItem[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: 'err' | 'okay'; text: string } | null>(null);

  const load = useCallback(() => {
    setItems(null);
    api<{ items: Item[] }>(`/menus/${location}`)
      .then((d) => { setItems(d.items); setDirty(false); })
      .catch((e) => setToast({ kind: 'err', text: e.message }));
  }, [location]);

  useEffect(load, [load]);

  useEffect(() => {
    api<{ items: PageListItem[] }>('/pages?limit=100').then((d) => setPages(d.items)).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  if (!items) return <p className="muted">{toast ? toast.text : 'Đang tải…'}</p>;

  // Chỉ số của các mục thuộc ngôn ngữ đang sửa trong mảng đầy đủ
  const mine = items.map((item, index) => ({ item, index })).filter(({ item }) => item.locale === locale);

  const change = (next: Item[]) => { setItems(next); setDirty(true); };
  const update = (index: number, patch: Partial<Item>) => change(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  // Đổi chỗ hai mục liền kề của cùng ngôn ngữ
  const swap = (position: number, dir: -1 | 1) => {
    const a = mine[position].index;
    const b = mine[position + dir].index;
    const next = [...items];
    [next[a], next[b]] = [next[b], next[a]];
    change(next);
  };

  const useDefaults = () => change([
    ...items.filter((item) => item.locale !== locale),
    ...navItems[locale].map((entry) => ({ locale, label: entry.label, url: entry.href, isVisible: true })),
  ]);

  async function save() {
    setBusy(true);
    setToast(null);
    try {
      const body = { items: items!.map((item) => ({ ...item, label: item.label.trim(), url: item.url.trim() })) };
      const saved = await api<{ items: Item[] }>(`/menus/${location}`, { method: 'PUT', body });
      setItems(saved.items);
      setDirty(false);
      setToast({ kind: 'okay', text: 'Đã lưu menu (website cập nhật sau tối đa 30 giây)' });
      setTimeout(() => setToast(null), 4000);
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Không lưu được' });
    } finally {
      setBusy(false);
    }
  }

  // Gợi ý liên kết: các mục có sẵn của website và các trang CMS đã tạo
  const suggestions = [
    ...navItems[locale].map((entry) => ({ url: entry.href, label: entry.label })),
    ...pages.flatMap((page) => {
      const t = page.translations.find((x) => x.locale === locale);
      return t && !page.isHomePage ? [{ url: `/${t.slug}`, label: t.title }] : [];
    }),
    { url: '/', label: locale === 'vi' ? 'Trang chủ' : 'Home' },
  ];

  return (
    <>
      <div className="head">
        <h1>Menu</h1>
        <div className="row">
          <div className="tabs" role="tablist" aria-label="Ngôn ngữ">
            {LOCALES.map((l) => <button key={l} role="tab" aria-selected={locale === l} onClick={() => setLocale(l)}>{l.toUpperCase()}</button>)}
          </div>
          <button className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu menu'}</button>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Vị trí menu" style={{ marginBottom: 16 }}>
        {LOCATIONS.map((l) => (
          <button key={l.value} role="tab" aria-selected={location === l.value}
            onClick={() => { if (!dirty || confirm('Bỏ các thay đổi chưa lưu của menu này?')) setLocation(l.value); }}>{l.label}</button>
        ))}
      </div>

      <section className="card pad stack">
        <h2>{LOCATIONS.find((l) => l.value === location)?.label} · {locale.toUpperCase()}</h2>

        {mine.length === 0 && (
          <div className="alert">
            Chưa có mục nào, website đang dùng menu mặc định.{' '}
            <button className="btn sm" onClick={useDefaults}>Bắt đầu từ menu mặc định</button>
          </div>
        )}

        {mine.map(({ item, index }, position) => (
          <div className="list-item" key={index}>
            <div className="row" style={{ alignItems: 'end' }}>
              <div className="field" style={{ flex: 1, minWidth: 160 }}>
                <label htmlFor={`l${index}`}>Tên hiển thị</label>
                <input id={`l${index}`} type="text" maxLength={100} value={item.label} onChange={(e) => update(index, { label: e.target.value })} />
              </div>
              <div className="field" style={{ flex: 1, minWidth: 200 }}>
                <label htmlFor={`u${index}`}>Liên kết</label>
                <input id={`u${index}`} type="text" list="menu-links" value={item.url} placeholder="/du-an hoặc https://…" onChange={(e) => update(index, { url: e.target.value })} />
              </div>
              <label className="check"><input type="checkbox" checked={item.isVisible} onChange={(e) => update(index, { isVisible: e.target.checked })} /> Hiện</label>
              <span className="row" style={{ gap: 4 }}>
                <button type="button" className="btn sm" aria-label="Lên" disabled={position === 0} onClick={() => swap(position, -1)}>↑</button>
                <button type="button" className="btn sm" aria-label="Xuống" disabled={position === mine.length - 1} onClick={() => swap(position, 1)}>↓</button>
                <button type="button" className="btn sm danger" onClick={() => change(items.filter((_, i) => i !== index))}>Xóa</button>
              </span>
            </div>
          </div>
        ))}

        <datalist id="menu-links">
          {suggestions.map((s) => <option key={s.url} value={s.url}>{s.label}</option>)}
        </datalist>

        <div className="row">
          <button className="btn sm" disabled={mine.length >= 12} onClick={() => change([...items, { locale, label: '', url: '', isVisible: true }])}>+ Thêm mục</button>
          <span className="hint">Liên kết nội bộ viết dạng /du-an (website tự thêm /vi hoặc /en). Tối đa 12 mục mỗi ngôn ngữ.</span>
        </div>
      </section>

      {toast && (
        <div className={`card pad toast alert ${toast.kind}`} role={toast.kind === 'err' ? 'alert' : 'status'}>
          {toast.text}
          <button className="btn sm" style={{ marginLeft: 10 }} onClick={() => setToast(null)}>Đóng</button>
        </div>
      )}
    </>
  );
}

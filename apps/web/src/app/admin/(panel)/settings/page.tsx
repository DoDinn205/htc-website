'use client';

import { useEffect, useState } from 'react';
import { MediaPickerModal, thumb } from '@/components/admin/MediaLibrary';
import { api } from '@/lib/admin-api';

type Group = 'general' | 'contact' | 'social' | 'branding';
type Settings = Record<Group, Record<string, unknown>>;
type Field = { group: Group; key: string; label: string; kind: 'text' | 'area' | 'vi-en' | 'vi-en-area' | 'image'; hint?: string; placeholder?: string };

const SECTIONS: { title: string; fields: Field[] }[] = [
  { title: 'Thông tin chung', fields: [
    { group: 'general', key: 'companyName', label: 'Tên công ty', kind: 'vi-en' },
    { group: 'general', key: 'tagline', label: 'Khẩu hiệu', kind: 'vi-en' },
    { group: 'general', key: 'footerNote', label: 'Ghi chú chân trang', kind: 'vi-en-area', hint: 'Hiện dưới tên công ty ở chân trang, ví dụ giấy phép kinh doanh.' },
  ] },
  { title: 'Liên hệ', fields: [
    { group: 'contact', key: 'address', label: 'Địa chỉ', kind: 'vi-en-area' },
    { group: 'contact', key: 'workingHours', label: 'Giờ làm việc', kind: 'vi-en' },
    { group: 'contact', key: 'phone', label: 'Số điện thoại', kind: 'text' },
    { group: 'contact', key: 'hotline', label: 'Hotline', kind: 'text' },
    { group: 'contact', key: 'email', label: 'Email', kind: 'text' },
  ] },
  { title: 'Mạng xã hội', fields: [
    { group: 'social', key: 'facebook', label: 'Facebook', kind: 'text', placeholder: 'https://facebook.com/…' },
    { group: 'social', key: 'youtube', label: 'YouTube', kind: 'text', placeholder: 'https://youtube.com/…' },
    { group: 'social', key: 'linkedin', label: 'LinkedIn', kind: 'text', placeholder: 'https://linkedin.com/…' },
    { group: 'social', key: 'zalo', label: 'Zalo', kind: 'text', placeholder: 'https://zalo.me/…' },
  ] },
  { title: 'Thương hiệu', fields: [
    { group: 'branding', key: 'logoUrl', label: 'Logo', kind: 'image', hint: 'Để trống để dùng chữ "HTC." mặc định. Nên dùng ảnh nền trong suốt (PNG/SVG).' },
  ] },
];

export default function SettingsPage() {
  const [data, setData] = useState<Settings | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const [toast, setToast] = useState<{ kind: 'err' | 'okay'; text: string } | null>(null);

  useEffect(() => {
    api<Settings>('/settings').then(setData).catch((e) => setToast({ kind: 'err', text: e.message }));
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  if (!data) return <p className="muted">{toast ? toast.text : 'Đang tải…'}</p>;

  const read = (f: Field, locale?: 'vi' | 'en'): string => {
    const value = data[f.group][f.key];
    if (locale) return ((value as Record<string, string> | undefined)?.[locale]) ?? '';
    return typeof value === 'string' ? value : '';
  };

  const write = (f: Field, value: string, locale?: 'vi' | 'en') => {
    setData((current) => {
      if (!current) return current;
      const group = { ...current[f.group] };
      group[f.key] = locale ? { ...((group[f.key] as Record<string, string>) ?? {}), [locale]: value } : value;
      return { ...current, [f.group]: group };
    });
    setDirty(true);
  };

  async function save() {
    setBusy(true);
    setToast(null);
    try {
      setData(await api<Settings>('/settings', { method: 'PUT', body: data }));
      setDirty(false);
      setToast({ kind: 'okay', text: 'Đã lưu cài đặt (website cập nhật sau tối đa 30 giây)' });
      setTimeout(() => setToast(null), 4000);
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Không lưu được' });
    } finally {
      setBusy(false);
    }
  }

  const render = (f: Field) => {
    const id = `${f.group}-${f.key}`;

    if (f.kind === 'vi-en' || f.kind === 'vi-en-area') {
      return (
        <div className="field" key={id}>
          <span className="lbl">{f.label}</span>
          <div className="row" style={{ alignItems: 'start' }}>
            {(['vi', 'en'] as const).map((l) => (
              <div key={l} style={{ flex: 1, minWidth: 220 }}>
                {f.kind === 'vi-en'
                  ? <input aria-label={`${f.label} (${l.toUpperCase()})`} type="text" placeholder={l.toUpperCase()} value={read(f, l)} onChange={(e) => write(f, e.target.value, l)} />
                  : <textarea aria-label={`${f.label} (${l.toUpperCase()})`} style={{ minHeight: 72 }} placeholder={l.toUpperCase()} value={read(f, l)} onChange={(e) => write(f, e.target.value, l)} />}
              </div>
            ))}
          </div>
          {f.hint && <span className="hint">{f.hint}</span>}
        </div>
      );
    }

    if (f.kind === 'image') {
      const url = read(f);
      return (
        <div className="field" key={id}>
          <label htmlFor={id}>{f.label}</label>
          <div className="row" style={{ alignItems: 'start' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {url && <img className="thumb-preview" style={{ objectFit: 'contain', background: 'var(--surface-2)' }} src={thumb(url)} alt="" />}
            <div className="stack" style={{ flex: 1, minWidth: 200, gap: 8 }}>
              <input id={id} type="text" value={url} placeholder="Chọn từ thư viện hoặc nhập đường dẫn" onChange={(e) => write(f, e.target.value)} />
              <span className="row" style={{ gap: 6 }}>
                <button type="button" className="btn sm" onClick={() => setPicker(true)}>Chọn từ thư viện</button>
                {url && <button type="button" className="btn sm danger" onClick={() => write(f, '')}>Bỏ logo</button>}
              </span>
            </div>
          </div>
          {f.hint && <span className="hint">{f.hint}</span>}
        </div>
      );
    }

    return (
      <div className="field" key={id}>
        <label htmlFor={id}>{f.label}</label>
        <input id={id} type="text" placeholder={f.placeholder} value={read(f)} onChange={(e) => write(f, e.target.value)} />
        {f.hint && <span className="hint">{f.hint}</span>}
      </div>
    );
  };

  return (
    <>
      <div className="head">
        <h1>Cài đặt website</h1>
        <button className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu cài đặt'}</button>
      </div>

      <div className="stack">
        {SECTIONS.map((section) => (
          <section className="card pad stack" key={section.title}>
            <h2>{section.title}</h2>
            {section.fields.map(render)}
          </section>
        ))}
      </div>

      {picker && <MediaPickerModal onClose={() => setPicker(false)} onPick={(item) => { write({ group: 'branding', key: 'logoUrl', label: '', kind: 'image' }, item.secureUrl); setPicker(false); }} />}

      {toast && (
        <div className={`card pad toast alert ${toast.kind}`} role={toast.kind === 'err' ? 'alert' : 'status'}>
          {toast.text}
          <button className="btn sm" style={{ marginLeft: 10 }} onClick={() => setToast(null)}>Đóng</button>
        </div>
      )}
    </>
  );
}

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LOCALES, api, type Locale } from '@/lib/admin-api';
import { slugify } from '@/lib/slug';
import { MediaPickerModal, thumb } from './MediaLibrary';
import { HtmlEditor } from './HtmlEditor';

type GalleryItem = { mediaId: string; url: string; caption: string };

// Form soạn thảo dùng chung cho Dịch vụ, Tin tức, Tuyển dụng: trường theo ngôn ngữ (tab VI/EN)
// và trường dùng chung (cột bên phải) được khai báo bằng cấu hình.
export type LocaleField = {
  key: string;
  label: string;
  kind: 'text' | 'area' | 'rich' | 'slug';
  hint?: string;
  required?: boolean;
  /** Các trường nhỏ xếp cùng một hàng */
  inline?: boolean;
};

export type SharedField = {
  key: string; // khóa trong dữ liệu trả về; ảnh dùng `coverImage` và gửi lên `coverImageId`
  label: string;
  kind: 'status' | 'number' | 'datetime' | 'date' | 'select' | 'multiselect' | 'image' | 'gallery';
  hint?: string;
  /** Danh sách lựa chọn cho kind 'select' */
  options?: { value: string; label: string }[];
  defaultValue?: string;
};

export type EditorConfig = {
  endpoint: string;
  listHref: string;
  backLabel: string;
  newTitle: string;
  titleKey: string; // trường dùng làm tên hiển thị và nguồn sinh slug
  localeFields: LocaleField[];
  sharedFields: SharedField[];
  deleteConfirm: string;
  /** Đường dẫn công khai của nội dung (từ bản dịch tiếng Việt), để mở nhanh trang trên website */
  viewPath?: (translation: Record<string, string>) => string;
};

type Data = {
  status: string;
  translations: ({ locale: Locale } & Record<string, unknown>)[];
  [key: string]: unknown;
};
type Shared = Record<string, unknown>;

// Ngày (không giờ) theo giờ Việt Nam: lưu cuối ngày 23:59:59 (UTC+7) để tin còn hiển thị hết ngày hạn
const toVnDate = (iso: unknown) => {
  if (typeof iso !== 'string' || !iso) return '';
  return new Date(new Date(iso).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
};
const fromVnDate = (value: string) => new Date(`${value}T23:59:59+07:00`).toISOString();

const toLocalInput = (iso: unknown) => {
  if (typeof iso !== 'string' || !iso) return '';
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export function ContentEditor({ config }: { config: EditorConfig }) {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const emptyTr = Object.fromEntries(config.localeFields.map((f) => [f.key, ''])) as Record<string, string>;

  const [loaded, setLoaded] = useState(isNew);
  const [locale, setLocale] = useState<Locale>('vi');
  const [tr, setTr] = useState<Record<Locale, Record<string, string>>>({ vi: emptyTr, en: emptyTr });
  const [slugTouched, setSlugTouched] = useState<Record<Locale, boolean>>({ vi: false, en: false });
  const [shared, setShared] = useState<Shared>(() => ({
    status: 'DRAFT',
    ...Object.fromEntries(config.sharedFields.filter((f) => f.kind === 'select').map((f) => [f.key, f.defaultValue ?? f.options?.[0]?.value ?? ''])),
    ...Object.fromEntries(config.sharedFields.filter((f) => f.kind === 'multiselect').map((f) => [f.key, f.defaultValue ? [f.defaultValue] : []])),
  }));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(false);
  const [galleryPicker, setGalleryPicker] = useState(false);
  const [toast, setToast] = useState<{ kind: 'err' | 'okay'; text: string } | null>(null);

  useEffect(() => {
    if (isNew) return;
    api<Data>(`${config.endpoint}/${id}`).then((data) => {
      const pick = (l: Locale) => {
        const t = data.translations.find((x) => x.locale === l);
        return Object.fromEntries(config.localeFields.map((f) => [f.key, t && typeof t[f.key] === 'string' ? (t[f.key] as string) : ''])) as Record<string, string>;
      };
      setTr({ vi: pick('vi'), en: pick('en') });
      setSlugTouched({ vi: true, en: true });

      const next: Shared = {};
      for (const f of config.sharedFields) {
        if (f.kind === 'datetime') next[f.key] = toLocalInput(data[f.key]);
        else if (f.kind === 'date') next[f.key] = toVnDate(data[f.key]);
        else if (f.kind === 'gallery') {
          const list = (data[f.key] as { mediaId: string; caption: string | null; media: { secureUrl: string } }[] | undefined) ?? [];
          next[f.key] = list.map((i) => ({ mediaId: i.mediaId, url: i.media.secureUrl, caption: i.caption ?? '' }));
        } else if (f.kind === 'multiselect') {
          next[f.key] = Array.isArray(data[f.key]) ? data[f.key] : [];
        } else if (f.kind === 'image') {
          const cover = data[f.key] as { id: string; secureUrl: string } | null;
          next[f.key] = cover ? { id: cover.id, url: cover.secureUrl } : null;
        } else next[f.key] = data[f.key] ?? (f.kind === 'number' ? 0 : '');
      }
      setShared(next);
      setLoaded(true);
    }).catch((e) => setToast({ kind: 'err', text: e.message }));
  }, [id, isNew, config]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const setField = (field: LocaleField, value: string) => {
    setTr((current) => {
      const next = { ...current[locale], [field.key]: value };
      if (field.key === config.titleKey && !slugTouched[locale]) {
        const slugField = config.localeFields.find((f) => f.kind === 'slug');
        if (slugField) next[slugField.key] = slugify(value);
      }
      return { ...current, [locale]: next };
    });
    if (field.kind === 'slug') setSlugTouched((s) => ({ ...s, [locale]: true }));
    setDirty(true);
  };

  const setShare = (key: string, value: unknown) => { setShared((s) => ({ ...s, [key]: value })); setDirty(true); };

  async function save() {
    setBusy(true);
    setToast(null);

    try {
      const translations = LOCALES.filter((l) => l === 'vi' || Object.values(tr[l]).some((v: string) => v.trim())).map((l) => ({ locale: l, ...tr[l] }));

      const body: Record<string, unknown> = { translations };
      for (const f of config.sharedFields) {
        const value = shared[f.key];
        if (f.kind === 'gallery') body[f.key] = ((value as GalleryItem[] | undefined) ?? []).map((i) => ({ mediaId: i.mediaId, caption: i.caption.trim() || undefined }));
        else if (f.kind === 'image') body[`${f.key}Id`] = (value as { id: string } | null)?.id ?? null;
        else if (f.kind === 'datetime') body[f.key] = value ? new Date(value as string).toISOString() : null;
        else if (f.kind === 'date') body[f.key] = value ? fromVnDate(value as string) : null;
        else if (f.kind === 'number') body[f.key] = Number(value) || 0;
        else body[f.key] = value;
      }

      if (isNew) {
        const created = await api<{ id: string }>(config.endpoint, { method: 'POST', body });
        setDirty(false);
        window.location.href = `${config.listHref}/${created.id}`;
        return;
      }

      await api(`${config.endpoint}/${id}`, { method: 'PUT', body });
      setDirty(false);
      setToast({ kind: 'okay', text: 'Đã lưu' });
      setTimeout(() => setToast(null), 3500);
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Không lưu được' });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm(config.deleteConfirm)) return;
    try {
      await api(`${config.endpoint}/${id}`, { method: 'DELETE' });
      setDirty(false);
      window.location.href = config.listHref;
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Không xóa được' });
    }
  }

  if (!loaded) return <p className="muted">{toast ? toast.text : 'Đang tải…'}</p>;

  const heading = tr.vi[config.titleKey] || tr.en[config.titleKey] || config.newTitle;
  const slugKey = config.localeFields.find((f) => f.kind === 'slug')?.key;
  const imageField = config.sharedFields.find((f) => f.kind === 'image');
  const galleryField = config.sharedFields.find((f) => f.kind === 'gallery');
  const gallery = galleryField ? ((shared[galleryField.key] as GalleryItem[] | undefined) ?? []) : [];
  const setGallery = (next: GalleryItem[]) => galleryField && setShare(galleryField.key, next);
  const imageValue = imageField ? (shared[imageField.key] as { id: string; url: string } | null) : null;

  const renderField = (f: LocaleField) => {
    const id = `f-${f.key}`;
    const value = tr[locale][f.key] ?? '';
    const label = <label htmlFor={id}>{f.kind === 'slug' ? `${f.label} (${locale.toUpperCase()})` : f.label}{f.required && locale === 'vi' ? <span className="req"> *</span> : null}</label>;

    if (f.kind === 'rich') {
      return (
        <div className="field" key={f.key}>
          {label}
          <HtmlEditor id={id} value={value} rows={14} onChange={(v) => setField(f, v)} />
          {f.hint && <span className="hint">{f.hint}</span>}
        </div>
      );
    }

    if (f.kind === 'area') {
      return (
        <div className="field" key={f.key}>
          {label}
          <textarea id={id} style={{ minHeight: 100 }} value={value} onChange={(e) => setField(f, e.target.value)} />
          {f.hint && <span className="hint">{f.hint}</span>}
        </div>
      );
    }

    return (
      <div className="field" key={f.key} style={f.inline ? { flex: 1, minWidth: 200 } : undefined}>
        {label}
        <input id={id} type="text" value={value} onChange={(e) => setField(f, e.target.value)} />
        {f.hint && <span className="hint">{f.hint}</span>}
      </div>
    );
  };

  // Các trường inline liền nhau được gom vào một hàng
  const rows: (LocaleField | LocaleField[])[] = [];
  for (const f of config.localeFields) {
    const last = rows[rows.length - 1];
    if (f.inline && Array.isArray(last)) last.push(f);
    else rows.push(f.inline ? [f] : f);
  }

  return (
    <>
      <div className="head">
        <div>
          <Link href={config.listHref} className="muted">{config.backLabel}</Link>
          <h1 style={{ marginTop: 4 }}>{heading}</h1>
        </div>
        <div className="row">
          <div className="tabs" role="tablist" aria-label="Ngôn ngữ">
            {LOCALES.map((l) => <button key={l} role="tab" aria-selected={locale === l} onClick={() => setLocale(l)}>{l.toUpperCase()}</button>)}
          </div>
          <button className="btn primary" disabled={busy || (!dirty && !isNew)} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
        </div>
      </div>

      <div className="editor">
        <section className="card pad stack">
          <h2>Nội dung ({locale.toUpperCase()})</h2>
          {locale === 'en' && <div className="hint">Để trống toàn bộ nếu chưa có bản tiếng Anh; nội dung sẽ không hiện ở website tiếng Anh.</div>}
          {rows.map((row, index) => Array.isArray(row)
            ? <div className="row" style={{ alignItems: 'start' }} key={index}>{row.map(renderField)}</div>
            : renderField(row))}
          {galleryField && (
            <div className="field">
              <label>{galleryField.label}</label>
              <div className="gallery-edit">
                {gallery.map((item, index) => (
                  <div className="gallery-edit__item" key={`${item.mediaId}-${index}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(item.url)} alt="" />
                    <div className="field">
                      <label htmlFor={`cap-${index}`}>Chú thích ảnh {index + 1}</label>
                      <textarea id={`cap-${index}`} rows={2} maxLength={500} value={item.caption}
                        onChange={(e) => setGallery(gallery.map((g, i) => (i === index ? { ...g, caption: e.target.value } : g)))} />
                    </div>
                    <span className="row" style={{ gap: 6 }}>
                      <button type="button" className="btn sm" disabled={index === 0}
                        onClick={() => { const n = [...gallery]; [n[index - 1], n[index]] = [n[index], n[index - 1]]; setGallery(n); }}>↑</button>
                      <button type="button" className="btn sm" disabled={index === gallery.length - 1}
                        onClick={() => { const n = [...gallery]; [n[index + 1], n[index]] = [n[index], n[index + 1]]; setGallery(n); }}>↓</button>
                      <button type="button" className="btn sm danger" onClick={() => setGallery(gallery.filter((_, i) => i !== index))}>Xóa</button>
                    </span>
                  </div>
                ))}
              </div>
              <span className="row" style={{ marginTop: 8 }}>
                <button type="button" className="btn sm" onClick={() => setGalleryPicker(true)}>+ Thêm ảnh</button>
              </span>
              {galleryField.hint && <span className="hint">{galleryField.hint}</span>}
            </div>
          )}
          {slugKey && <span className="hint">Slug riêng cho từng ngôn ngữ và có hiệu lực ngay khi nội dung đã xuất bản.</span>}
        </section>

        <aside className="stack" style={{ position: 'sticky', top: 16 }}>
          <section className="card pad stack">
            <h2>Hiển thị</h2>
            {config.sharedFields.filter((f) => f.kind !== 'image' && f.kind !== 'gallery').map((f) => (
              <div className="field" key={f.key}>
                <label htmlFor={`s-${f.key}`}>{f.label}</label>
                {f.kind === 'status' ? (
                  <select id={`s-${f.key}`} value={String(shared[f.key] ?? 'DRAFT')} onChange={(e) => setShare(f.key, e.target.value)}>
                    <option value="DRAFT">Nháp (không hiện ở website)</option>
                    <option value="PUBLISHED">Đã xuất bản</option>
                    <option value="ARCHIVED">Lưu trữ</option>
                  </select>
                ) : f.kind === 'multiselect' ? (
                  <div className="checks" role="group" aria-label={f.label}>
                    {f.options?.map((o) => {
                      const current = (shared[f.key] as string[] | undefined) ?? [];
                      return (
                        <label key={o.value} className="check">
                          <input type="checkbox" checked={current.includes(o.value)}
                            onChange={(e) => setShare(f.key, e.target.checked ? [...current, o.value] : current.filter((v) => v !== o.value))} />
                          {o.label}
                        </label>
                      );
                    })}
                    {((shared[f.key] as string[] | undefined) ?? []).length === 0 && <span className="hint" style={{ color: '#b3261e' }}>Chọn ít nhất một mục (nếu để trống sẽ lưu là Tin công ty).</span>}
                  </div>
                ) : f.kind === 'select' ? (
                  <select id={`s-${f.key}`} value={String(shared[f.key] ?? '')} onChange={(e) => setShare(f.key, e.target.value)}>
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                  <input id={`s-${f.key}`} type={f.kind === 'number' ? 'number' : f.kind === 'date' ? 'date' : 'datetime-local'} value={String(shared[f.key] ?? '')}
                    onChange={(e) => setShare(f.key, e.target.value)} />
                )}
                {f.kind === 'status' && shared[f.key] !== 'PUBLISHED' && (
                  <span className="hint" style={{ color: '#b3261e', fontWeight: 600 }}>
                    Chỉ nội dung ở trạng thái “Đã xuất bản” mới hiện trên website. Chọn “Đã xuất bản” rồi bấm Lưu.
                  </span>
                )}
                {f.kind === 'status' && shared[f.key] === 'PUBLISHED' && !isNew && config.viewPath && tr.vi[slugKey ?? ''] && (
                  <a className="hint" href={config.viewPath(tr.vi)} target="_blank" rel="noreferrer">Xem trên website ↗</a>
                )}
                {f.hint && <span className="hint">{f.hint}</span>}
              </div>
            ))}
            {!isNew && <button className="btn danger" onClick={remove}>Xóa</button>}
          </section>

          {imageField && (
            <section className="card pad stack">
              <h2>{imageField.label}</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {imageValue && <img className="thumb-preview" style={{ width: '100%' }} src={thumb(imageValue.url)} alt="" />}
              <span className="row" style={{ gap: 6 }}>
                <button type="button" className="btn sm" onClick={() => setPicker(true)}>{imageValue ? 'Đổi ảnh' : 'Chọn ảnh'}</button>
                {imageValue && <button type="button" className="btn sm danger" onClick={() => setShare(imageField.key, null)}>Bỏ ảnh</button>}
              </span>
            </section>
          )}
        </aside>
      </div>

      {galleryPicker && galleryField && (
        <MediaPickerModal onClose={() => setGalleryPicker(false)}
          onPick={(item) => { setGallery([...gallery, { mediaId: item.id, url: item.secureUrl, caption: '' }]); setGalleryPicker(false); }} />
      )}

      {picker && imageField && (
        <MediaPickerModal onClose={() => setPicker(false)} onPick={(item) => { setShare(imageField.key, { id: item.id, url: item.secureUrl }); setPicker(false); }} />
      )}

      {toast && (
        <div className={`card pad toast alert ${toast.kind}`} role={toast.kind === 'err' ? 'alert' : 'status'}>
          {toast.text}
          <button className="btn sm" style={{ marginLeft: 10 }} onClick={() => setToast(null)}>Đóng</button>
        </div>
      )}
    </>
  );
}

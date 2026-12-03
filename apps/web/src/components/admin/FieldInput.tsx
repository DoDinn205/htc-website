'use client';

import { useId, useState } from 'react';
import type { FieldDef } from '@/lib/admin-api';
import { MediaLibrary, thumb } from './MediaLibrary';

type Value = unknown;
export type Content = Record<string, Value>;

/** Bỏ khóa rỗng để server không gặp chuỗi rỗng ở trường tuỳ chọn (ví dụ url). */
export function cleanContent(value: Value): Value {
  if (Array.isArray(value)) {
    return value.map(cleanContent).filter((item) => item !== undefined && !(typeof item === 'object' && item && Object.keys(item).length === 0));
  }
  if (value && typeof value === 'object') {
    const out: Content = {};
    for (const [key, item] of Object.entries(value as Content)) {
      const cleaned = cleanContent(item);
      if (cleaned === '' || cleaned === null || cleaned === undefined) continue;
      out[key] = cleaned;
    }
    return out;
  }
  return value;
}

export function hasContent(content: Content | undefined) {
  return !!content && Object.keys(cleanContent(content) as Content).length > 0;
}

type Props = {
  field: FieldDef;
  value: Value;
  onChange: (value: Value) => void;
};

export function FieldInput({ field, value, onChange }: Props) {
  const id = useId();
  const label = (
    <label htmlFor={id}>
      {field.label ?? field.key} {field.required && <span className="req" aria-label="bắt buộc">*</span>}
    </label>
  );

  switch (field.type) {
    case 'textarea':
      return (
        <div className="field">
          {label}
          <textarea id={id} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
        </div>
      );

    case 'richtext':
      return (
        <div className="field">
          {label}
          <textarea id={id} className="rich" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
          <span className="hint">
            Nhập HTML đơn giản: &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;&lt;li&gt;, &lt;a href&gt;. Mã không an toàn sẽ bị server loại bỏ khi lưu.
          </span>
        </div>
      );

    case 'number':
      return (
        <div className="field">
          {label}
          <input id={id} type="number" value={(value as number | string) ?? ''}
            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />
        </div>
      );

    case 'boolean':
      return (
        <div className="field">
          <span className="check">
            <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
            {label}
          </span>
        </div>
      );

    case 'select':
      return (
        <div className="field">
          {label}
          <select id={id} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)}>
            <option value="">— Chọn —</option>
            {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      );

    case 'image':
      return <ImageInput id={id} label={label} value={(value as string) ?? ''} onChange={onChange} />;

    case 'url':
      return (
        <div className="field">
          {label}
          <input id={id} type="text" inputMode="url" value={(value as string) ?? ''}
            placeholder="/vi/du-an hoặc https://…" onChange={(e) => onChange(e.target.value)} />
        </div>
      );

    case 'list':
      return <ListInput field={field} value={value} onChange={onChange} />;

    default:
      return (
        <div className="field">
          {label}
          <input id={id} type="text" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
  }
}

function ListInput({ field, value, onChange }: Props) {
  const items = Array.isArray(value) ? (value as Content[]) : [];
  const max = field.maxItems ?? 50;

  const update = (next: Content[]) => onChange(next);

  return (
    <div className="field">
      <span className="lbl">
        {field.label ?? field.key} {field.required && <span className="req">*</span>}
        <span className="muted" style={{ fontWeight: 400 }}> ({items.length}/{max})</span>
      </span>

      {items.map((item, index) => (
        <div className="list-item" key={index}>
          <div className="row between">
            <strong>Mục {index + 1}</strong>
            <span className="row" style={{ gap: 4 }}>
              <button type="button" className="btn sm" disabled={index === 0} aria-label="Lên"
                onClick={() => { const n = [...items]; [n[index - 1], n[index]] = [n[index], n[index - 1]]; update(n); }}>↑</button>
              <button type="button" className="btn sm" disabled={index === items.length - 1} aria-label="Xuống"
                onClick={() => { const n = [...items]; [n[index + 1], n[index]] = [n[index], n[index + 1]]; update(n); }}>↓</button>
              <button type="button" className="btn sm danger" onClick={() => update(items.filter((_, i) => i !== index))}>Xóa</button>
            </span>
          </div>
          {field.itemFields?.map((sub) => (
            <FieldInput key={sub.key} field={sub} value={item[sub.key]}
              onChange={(v) => { const n = [...items]; n[index] = { ...item, [sub.key]: v }; update(n); }} />
          ))}
        </div>
      ))}

      <div>
        <button type="button" className="btn sm" disabled={items.length >= max} onClick={() => update([...items, {}])}>
          + Thêm mục
        </button>
      </div>
    </div>
  );
}

function ImageInput({ id, label, value, onChange }: { id: string; label: React.ReactNode; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="field">
      {label}
      <div className="row" style={{ alignItems: 'start' }}>
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="thumb-preview" src={thumb(value)} alt="" />
        )}
        <div className="stack" style={{ flex: 1, minWidth: 200, gap: 8 }}>
          <input id={id} type="text" inputMode="url" value={value} placeholder="Chọn từ thư viện hoặc nhập đường dẫn ảnh"
            onChange={(e) => onChange(e.target.value)} />
          <span className="row" style={{ gap: 6 }}>
            <button type="button" className="btn sm" onClick={() => setOpen(true)}>Chọn từ thư viện</button>
            {value && <button type="button" className="btn sm danger" onClick={() => onChange('')}>Bỏ ảnh</button>}
          </span>
        </div>
      </div>

      {open && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Chọn ảnh" onClick={() => setOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="head">
              <h2>Chọn ảnh</h2>
              <button type="button" className="btn sm" onClick={() => setOpen(false)}>Đóng</button>
            </div>
            <MediaLibrary onPick={(item) => { onChange(item.secureUrl); setOpen(false); }} />
          </div>
        </div>
      )}
    </div>
  );
}

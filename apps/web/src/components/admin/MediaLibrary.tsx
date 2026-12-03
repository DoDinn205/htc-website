'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, uploadImage, type MediaConfig, type MediaItem } from '@/lib/admin-api';

type Props = { onPick?: (item: MediaItem) => void };

// Thumbnail nhỏ qua Cloudinary để lưới ảnh nhẹ
export function thumb(url: string) {
  return url.replace('/upload/', '/upload/c_fill,w_320,h_240,f_auto,q_auto/');
}

export function MediaLibrary({ onPick }: Props) {
  const [config, setConfig] = useState<MediaConfig | null>(null);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page), limit: '24' });
    if (search.trim()) params.set('search', search.trim());

    api<{ items: MediaItem[]; pagination: { totalPages: number } }>(`/media?${params}`)
      .then((data) => { setItems(data.items); setTotalPages(Math.max(1, data.pagination.totalPages)); })
      .catch((e) => setError(e.message));
  }, [page, search]);

  useEffect(() => { api<MediaConfig>('/media/config').then(setConfig).catch((e) => setError(e.message)); }, []);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function upload(files: FileList | null) {
    if (!files?.length || !config) return;
    setBusy(true);
    setError('');
    const failed: string[] = [];

    for (const file of Array.from(files)) {
      try { await uploadImage(file, config); } catch (e) { failed.push(`${file.name}: ${e instanceof Error ? e.message : 'lỗi'}`); }
    }

    if (failed.length) setError(failed.join(' | '));
    if (input.current) input.current.value = '';
    setBusy(false);
    setPage(1);
    load();
  }

  async function remove(item: MediaItem) {
    if (!confirm('Xóa ảnh này khỏi thư viện (và Cloudinary)?')) return;
    try { await api(`/media/${item.id}`, { method: 'DELETE' }); load(); } catch (e) { setError(e instanceof Error ? e.message : 'Không xóa được'); }
  }

  async function saveAlt(item: MediaItem, altText: string) {
    if ((item.altText ?? '') === altText) return;
    try { await api(`/media/${item.id}`, { method: 'PATCH', body: { altText } }); load(); } catch (e) { setError(e instanceof Error ? e.message : 'Không lưu được'); }
  }

  if (config && !config.enabled) {
    return (
      <div className="alert err" role="alert">
        Chưa cấu hình Cloudinary. Đặt <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>,{' '}
        <code>CLOUDINARY_API_SECRET</code> trong <code>apps/api/.env</code> rồi khởi động lại API.
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="row">
        <input className="input" style={{ maxWidth: 260 }} type="text" placeholder="Tìm theo tên hoặc mô tả…"
          aria-label="Tìm ảnh" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <button className="btn primary" disabled={busy || !config} onClick={() => input.current?.click()}>
          {busy ? 'Đang tải lên…' : '+ Tải ảnh lên'}
        </button>
        <input ref={input} type="file" hidden multiple accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml"
          onChange={(e) => upload(e.target.files)} />
        <span className="hint">Tối đa {config ? Math.round(config.maxBytes / 1048576) : 10} MB mỗi ảnh. JPG, PNG, WebP, GIF, AVIF, SVG.</span>
      </div>

      {error && <div className="alert err" role="alert">{error}</div>}

      <div className="media-grid">
        {items?.map((item) => (
          <figure key={item.id} className="media-item">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumb(item.secureUrl)} alt={item.altText ?? item.fileName ?? ''} loading="lazy" />
            <figcaption>
              <span className="media-name" title={item.fileName ?? ''}>{item.fileName ?? 'ảnh'}</span>
              <span className="hint">{item.width && item.height ? `${item.width}×${item.height}` : ''}{item.size ? ` · ${Math.round(item.size / 1024)} KB` : ''}</span>
              <input className="input" type="text" defaultValue={item.altText ?? ''} placeholder="Mô tả ảnh (alt)"
                aria-label="Mô tả ảnh" onBlur={(e) => saveAlt(item, e.target.value.trim())} />
              <span className="row" style={{ gap: 6 }}>
                {onPick && <button className="btn sm primary" onClick={() => onPick(item)}>Chọn</button>}
                <button className="btn sm danger" onClick={() => remove(item)}>Xóa</button>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
      {items?.length === 0 && <p className="muted">Chưa có ảnh nào. Bấm “Tải ảnh lên” để bắt đầu.</p>}
      {!items && !error && <p className="muted">Đang tải…</p>}

      {totalPages > 1 && (
        <div className="row">
          <button className="btn sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Trước</button>
          <span className="muted">Trang {page}/{totalPages}</span>
          <button className="btn sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Sau →</button>
        </div>
      )}
    </div>
  );
}

/** Hộp thoại chọn ảnh từ thư viện, dùng cho trường ảnh, ảnh bìa và gallery. */
export function MediaPickerModal({ onPick, onClose }: { onPick: (item: MediaItem) => void; onClose: () => void }) {
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Chọn ảnh" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="head">
          <h2>Chọn ảnh</h2>
          <button type="button" className="btn sm" onClick={onClose}>Đóng</button>
        </div>
        <MediaLibrary onPick={onPick} />
      </div>
    </div>
  );
}

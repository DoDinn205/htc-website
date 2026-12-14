'use client';

import { useId, useRef, useState } from 'react';
import { MediaPickerModal } from './MediaLibrary';

type Props = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  rows?: number;
};

function escapeAttr(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/** Soạn nội dung dạng HTML thuần, có thanh công cụ, chèn ảnh từ thư viện và xem trước. */
export function HtmlEditor({ value, onChange, id, rows = 10 }: Props) {
  const autoId = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState(false);

  function insert(before: string, after = '', placeholder = '') {
    const el = area.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + before.length;
      el.setSelectionRange(pos, pos + selected.length);
    });
  }

  function link() {
    const url = window.prompt('Đường dẫn liên kết (https://… hoặc /vi/…)');
    if (url) insert(`<a href="${escapeAttr(url)}">`, '</a>', 'nội dung liên kết');
  }

  const buttons: { label: string; title: string; run: () => void }[] = [
    { label: 'P', title: 'Đoạn văn', run: () => insert('<p>', '</p>', 'Nội dung') },
    { label: 'H2', title: 'Tiêu đề lớn', run: () => insert('<h2>', '</h2>', 'Tiêu đề') },
    { label: 'H3', title: 'Tiêu đề nhỏ', run: () => insert('<h3>', '</h3>', 'Tiêu đề') },
    { label: 'B', title: 'In đậm', run: () => insert('<strong>', '</strong>', 'in đậm') },
    { label: 'I', title: 'In nghiêng', run: () => insert('<em>', '</em>', 'in nghiêng') },
    { label: '• Danh sách', title: 'Danh sách gạch đầu dòng', run: () => insert('<ul>\n  <li>', '</li>\n</ul>', 'Mục 1') },
    { label: '1. Danh sách', title: 'Danh sách đánh số', run: () => insert('<ol>\n  <li>', '</li>\n</ol>', 'Mục 1') },
    { label: 'Liên kết', title: 'Chèn liên kết', run: link },
  ];

  return (
    <div className="html-editor">
      <div className="html-editor__bar" role="toolbar" aria-label="Công cụ soạn HTML">
        {buttons.map((b) => (
          <button key={b.label} type="button" className="btn btn-sm" title={b.title} onClick={b.run}>{b.label}</button>
        ))}
        <button type="button" className="btn btn-sm" onClick={() => setPicking(true)}>Chèn ảnh</button>
        <button type="button" className={`btn btn-sm${preview ? ' active' : ''}`} onClick={() => setPreview((v) => !v)}>
          {preview ? 'Quay lại soạn thảo' : 'Xem trước'}
        </button>
      </div>

      {preview ? (
        <iframe
          title="Xem trước nội dung"
          className="html-editor__preview"
          sandbox=""
          srcDoc={`<!doctype html><meta charset="utf-8"><style>body{font:15px/1.7 system-ui,sans-serif;color:#1b2433;margin:12px}img{max-width:100%;height:auto}figure{margin:16px 0}figcaption{font-size:13px;color:#667}a{color:#0b2a4a}</style>${value}`}
        />
      ) : (
        <textarea
          ref={area} id={id ?? autoId} className="rich" rows={rows} value={value}
          spellCheck={false} onChange={(e) => onChange(e.target.value)}
        />
      )}

      <span className="hint">
        Viết HTML thuần. Hỗ trợ p, h2–h5, strong, em, ul/ol, a, img, figure/figcaption, table, video YouTube/Vimeo (iframe). Mã không an toàn bị server loại bỏ khi lưu.
      </span>

      {picking && (
        <MediaPickerModal
          onClose={() => setPicking(false)}
          onPick={(item) => {
            setPicking(false);
            const alt = escapeAttr(item.altText ?? '');
            insert(`<figure><img src="${item.secureUrl}" alt="${alt}" loading="lazy"><figcaption>`, '</figcaption></figure>', 'Chú thích ảnh (có thể xóa)');
          }}
        />
      )}
    </div>
  );
}

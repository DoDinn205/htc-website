'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FieldInput, cleanContent, hasContent, type Content } from '@/components/admin/FieldInput';
import {
  LOCALES, api,
  type Locale, type PageDetail, type RevisionList, type SectionRow, type SectionTemplate,
} from '@/lib/admin-api';

type Meta = { title: string; slug: string; metaTitle: string; metaDescription: string };
type Draft = { vi: Content; en: Content };
type Card = {
  key: string; // id thật, hoặc "new:..." khi chưa lưu
  id: string | null;
  template: SectionTemplate;
  type: string;
  isVisible: boolean;
  draft: Draft;
  dirty: boolean;
};

const emptyMeta: Meta = { title: '', slug: '', metaTitle: '', metaDescription: '' };

export default function PageEditor() {
  const { id } = useParams<{ id: string }>();
  const [page, setPage] = useState<PageDetail | null>(null);
  const [templates, setTemplates] = useState<SectionTemplate[]>([]);
  const [revisions, setRevisions] = useState<RevisionList | null>(null);
  const [locale, setLocale] = useState<Locale>('vi');
  const [meta, setMeta] = useState<Record<Locale, Meta>>({ vi: emptyMeta, en: emptyMeta });
  const [isHome, setIsHome] = useState(false);
  const [metaDirty, setMetaDirty] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [toast, setToast] = useState<{ kind: 'err' | 'okay'; text: string } | null>(null);

  const say = (kind: 'err' | 'okay', text: string) => {
    setToast({ kind, text });
    if (kind === 'okay') setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const [detail, tpls, revs] = await Promise.all([
      api<PageDetail>(`/pages/${id}`),
      api<SectionTemplate[]>('/section-templates'),
      api<RevisionList>(`/pages/${id}/revisions`),
    ]);

    const byId = new Map(tpls.map((t) => [t.id, t]));

    setPage(detail);
    setTemplates(tpls.filter((t) => t.isActive !== false));
    setRevisions(revs);
    setIsHome(detail.isHomePage);
    setMetaDirty(false);
    setMeta({
      vi: toMeta(detail.translations.find((t) => t.locale === 'vi')),
      en: toMeta(detail.translations.find((t) => t.locale === 'en')),
    });
    setCards(
      detail.sections.flatMap((section: SectionRow) => {
        const template = (section.templateId && byId.get(section.templateId)) || section.template;
        if (!template) return [];
        return [{
          key: section.id, id: section.id, template, type: section.type, isVisible: section.isVisible, dirty: false,
          draft: {
            vi: (section.translations.find((t) => t.locale === 'vi')?.content ?? {}) as Content,
            en: (section.translations.find((t) => t.locale === 'en')?.content ?? {}) as Content,
          },
        }];
      }),
    );
  }, [id]);

  useEffect(() => {
    load().catch((e) => say('err', e.message));
  }, [load]);

  const anyDirty = metaDirty || cards.some((c) => c.dirty);

  useEffect(() => {
    if (!anyDirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [anyDirty]);

  const run = useCallback(async (label: string, work: () => Promise<string | void>) => {
    setBusy(label);
    setToast(null);
    try {
      const message = await work();
      if (message) say('okay', message);
    } catch (e) {
      say('err', e instanceof Error ? e.message : 'Có lỗi xảy ra');
    } finally {
      setBusy('');
    }
  }, []);

  const hasUnsaved = useMemo(() => cards.some((c) => c.id === null), [cards]);
  const title = meta.vi.title || meta.en.title || 'Trang';

  if (!page) return <p className="muted">{toast ? toast.text : 'Đang tải…'}</p>;

  const published = page.publishedVersion !== null && page.status === 'PUBLISHED';

  // ---------- Thông tin trang ----------
  const saveMeta = () => run('meta', async () => {
    const translations = LOCALES.filter((l) => meta[l].title.trim() && meta[l].slug.trim()).map((l) => ({
      locale: l,
      title: meta[l].title.trim(),
      slug: meta[l].slug.trim(),
      ...(meta[l].metaTitle.trim() ? { metaTitle: meta[l].metaTitle.trim() } : {}),
      ...(meta[l].metaDescription.trim() ? { metaDescription: meta[l].metaDescription.trim() } : {}),
    }));
    if (!translations.some((t) => t.locale === 'vi')) throw new Error('Cần có tiêu đề và slug tiếng Việt');
    await api(`/pages/${id}`, { method: 'PATCH', body: { isHomePage: isHome, translations } });
    await load();
    return 'Đã lưu thông tin trang';
  });

  // ---------- Section ----------
  const patchCard = (key: string, fn: (c: Card) => Card) =>
    setCards((list) => list.map((c) => (c.key === key ? fn(c) : c)));

  const saveCard = (card: Card) => run(`sec:${card.key}`, async () => {
    const translations = LOCALES
      .filter((l) => hasContent(card.draft[l]) || (card.id && page.sections.find((s) => s.id === card.id)?.translations.some((t) => t.locale === l)))
      .map((l) => ({ locale: l, content: cleanContent(card.draft[l]) as Content }));

    if (card.id) {
      await api(`/page-sections/${card.id}`, { method: 'PATCH', body: { translations } });
    } else {
      const order = Math.max(0, ...page.sections.map((s) => s.sortOrder)) + 10;
      await api('/page-sections', {
        method: 'POST',
        body: { pageId: id, templateId: card.template.id, type: card.template.name, sortOrder: order, translations },
      });
    }
    await load();
    return 'Đã lưu section (bản nháp)';
  });

  const move = (index: number, dir: -1 | 1) => run('order', async () => {
    if (anyDirty) throw new Error('Hãy lưu các thay đổi trước khi sắp xếp lại');
    const next = [...cards];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    await api(`/page-sections/page/${id}/order`, {
      method: 'PATCH',
      body: { items: next.map((c, i) => ({ id: c.id, sortOrder: (i + 1) * 10 })) },
    });
    await load();
  });

  const toggleVisible = (card: Card) => run('vis', async () => {
    await api(`/page-sections/${card.id}/visibility`, { method: 'PATCH', body: { isVisible: !card.isVisible } });
    await load();
  });

  const removeCard = (card: Card) => {
    if (!confirm('Xóa section này khỏi bản nháp?')) return;
    if (!card.id) return setCards((list) => list.filter((c) => c.key !== card.key));
    run('del', async () => { await api(`/page-sections/${card.id}`, { method: 'DELETE' }); await load(); });
  };

  const addCard = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (!template) return;
    const key = `new:${Date.now()}`;
    setCards((list) => [...list, { key, id: null, template, type: template.name, isVisible: true, draft: { vi: {}, en: {} }, dirty: true }]);
    setOpenKey(key);
  };

  // ---------- Xuất bản ----------
  const publish = () => run('publish', async () => {
    if (anyDirty) throw new Error('Còn thay đổi chưa lưu. Hãy lưu trước khi xuất bản.');
    await api(`/pages/${id}/publish`, { method: 'POST', body: note.trim() ? { note: note.trim() } : {} });
    setNote('');
    await load();
    return 'Đã xuất bản';
  });

  const unpublish = () => {
    if (!confirm('Gỡ trang khỏi website? Các phiên bản vẫn được giữ lại.')) return;
    run('unpublish', async () => { await api(`/pages/${id}/unpublish`, { method: 'POST' }); await load(); return 'Đã gỡ xuất bản'; });
  };

  const restore = (version: number) => {
    if (!confirm(`Khôi phục phiên bản ${version} vào bản nháp? Nội dung nháp hiện tại sẽ bị thay thế (bản đã xuất bản không đổi cho tới khi bạn xuất bản lại).`)) return;
    run('restore', async () => { await api(`/pages/${id}/revisions/${version}/restore`, { method: 'POST', body: {} }); await load(); return `Đã khôi phục phiên bản ${version} vào bản nháp`; });
  };

  return (
    <>
      <div className="head">
        <div>
          <Link href="/admin/pages" className="muted">← Danh sách trang</Link>
          <h1 style={{ marginTop: 4 }}>{title}</h1>
        </div>
        <div className="tabs" role="tablist" aria-label="Ngôn ngữ">
          {LOCALES.map((l) => (
            <button key={l} role="tab" aria-selected={locale === l} onClick={() => setLocale(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
      </div>

      <div className="editor">
        <div className="stack">
          {/* Thông tin trang */}
          <section className="card pad stack">
            <h2>Thông tin trang ({locale.toUpperCase()})</h2>
            {locale === 'en' && !page.translations.some((t) => t.locale === 'en') && (
              <div className="hint">Chưa có bản tiếng Anh. Nhập tiêu đề và slug rồi bấm Lưu để tạo.</div>
            )}
            <div className="field">
              <label htmlFor="m-title">Tiêu đề</label>
              <input id="m-title" type="text" value={meta[locale].title}
                onChange={(e) => { setMeta({ ...meta, [locale]: { ...meta[locale], title: e.target.value } }); setMetaDirty(true); }} />
            </div>
            <div className="field">
              <label htmlFor="m-slug">Slug (riêng cho {locale.toUpperCase()}, có hiệu lực ngay)</label>
              <input id="m-slug" type="text" value={meta[locale].slug}
                onChange={(e) => { setMeta({ ...meta, [locale]: { ...meta[locale], slug: e.target.value } }); setMetaDirty(true); }} />
              <span className="hint">Chữ thường, số, dấu gạch ngang. Trang chủ không hiển thị slug trong URL.</span>
            </div>
            <div className="field">
              <label htmlFor="m-mt">Meta title (SEO)</label>
              <input id="m-mt" type="text" value={meta[locale].metaTitle}
                onChange={(e) => { setMeta({ ...meta, [locale]: { ...meta[locale], metaTitle: e.target.value } }); setMetaDirty(true); }} />
            </div>
            <div className="field">
              <label htmlFor="m-md">Meta description (SEO)</label>
              <textarea id="m-md" value={meta[locale].metaDescription}
                onChange={(e) => { setMeta({ ...meta, [locale]: { ...meta[locale], metaDescription: e.target.value } }); setMetaDirty(true); }} />
            </div>
            <label className="check">
              <input type="checkbox" checked={isHome} onChange={(e) => { setIsHome(e.target.checked); setMetaDirty(true); }} />
              Đặt làm trang chủ
            </label>
            <div><button className="btn" disabled={!metaDirty || busy !== ''} onClick={saveMeta}>Lưu thông tin trang</button></div>
          </section>

          {/* Sections */}
          <h2>Sections ({cards.length})</h2>
          {cards.map((card, index) => {
            const open = openKey === card.key;
            return (
              <section className="card" key={card.key}>
                <div className="sec-head" onClick={() => setOpenKey(open ? null : card.key)}>
                  <span aria-hidden>{open ? '▾' : '▸'}</span>
                  <span className="grow">
                    {card.template.name}
                    {card.id === null && <span className="badge warn" style={{ marginLeft: 8 }}>Chưa lưu</span>}
                    {card.id !== null && card.dirty && <span className="badge warn" style={{ marginLeft: 8 }}>Đã sửa</span>}
                    {!card.isVisible && <span className="badge" style={{ marginLeft: 8 }}>Đang ẩn</span>}
                  </span>
                  <span className="row" style={{ gap: 4 }} onClick={(e) => e.stopPropagation()}>
                    <button className="btn sm" aria-label="Lên" disabled={index === 0 || hasUnsaved || busy !== ''} onClick={() => move(index, -1)}>↑</button>
                    <button className="btn sm" aria-label="Xuống" disabled={index === cards.length - 1 || hasUnsaved || busy !== ''} onClick={() => move(index, 1)}>↓</button>
                    {card.id && <button className="btn sm" onClick={() => toggleVisible(card)} disabled={busy !== ''}>{card.isVisible ? 'Ẩn' : 'Hiện'}</button>}
                    <button className="btn sm danger" onClick={() => removeCard(card)}>Xóa</button>
                  </span>
                </div>

                {open && (
                  <div className="sec-body">
                    <div className="hint" style={{ paddingTop: 12 }}>
                      Đang sửa nội dung bản <strong>{locale.toUpperCase()}</strong>.
                      {locale === 'en' && ' Nếu để trống, website sẽ hiển thị bản tiếng Việt.'}
                    </div>
                    {card.template.schema.fields.map((field) => (
                      <FieldInput key={`${card.key}-${locale}-${field.key}`} field={field}
                        value={card.draft[locale][field.key]}
                        onChange={(value) => patchCard(card.key, (c) => ({
                          ...c, dirty: true, draft: { ...c.draft, [locale]: { ...c.draft[locale], [field.key]: value } },
                        }))} />
                    ))}
                    <div className="row">
                      <button className="btn primary" disabled={!card.dirty || busy !== ''} onClick={() => saveCard(card)}>
                        {busy === `sec:${card.key}` ? 'Đang lưu…' : 'Lưu section'}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            );
          })}

          <div className="card pad row">
            <label htmlFor="add" className="lbl">Thêm section</label>
            <select id="add" className="input" style={{ width: 'auto', flex: 1, minWidth: 180 }} value=""
              onChange={(e) => addCard(e.target.value)}>
              <option value="">— Chọn loại section —</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.description ? ` — ${t.description}` : ''}</option>)}
            </select>
          </div>
        </div>

        {/* Cột phải: trạng thái, xuất bản, lịch sử */}
        <aside className="stack" style={{ position: 'sticky', top: 16 }}>
          <section className="card pad stack">
            <h2>Xuất bản</h2>
            <div className="row">
              <span className={`badge ${published ? 'ok' : ''}`}>{published ? `Đã xuất bản v${page.publishedVersion}` : 'Nháp'}</span>
              {page.hasDraftChanges && <span className="badge warn">Có thay đổi chưa xuất bản</span>}
            </div>
            {anyDirty && <div className="alert" style={{ color: 'var(--warn)' }}>Còn thay đổi chưa lưu trong trình soạn thảo.</div>}
            <div className="field">
              <label htmlFor="note">Ghi chú phiên bản</label>
              <input id="note" type="text" maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: cập nhật số liệu" />
            </div>
            <button className="btn primary" disabled={busy !== '' || anyDirty || (published && !page.hasDraftChanges)} onClick={publish}>
              {busy === 'publish' ? 'Đang xuất bản…' : 'Xuất bản'}
            </button>
            <a className="btn" href={`/${locale}/preview/${id}`} target="_blank" rel="noreferrer">Xem trước ({locale.toUpperCase()}) ↗</a>
            {published && <button className="btn danger" onClick={unpublish} disabled={busy !== ''}>Gỡ xuất bản</button>}
          </section>

          <section className="card pad stack">
            <h2>Lịch sử phiên bản</h2>
            {revisions?.items.length === 0 && <span className="muted">Chưa có phiên bản nào.</span>}
            {revisions?.items.map((rev) => (
              <div key={rev.id} className="row between" style={{ gap: 6 }}>
                <div>
                  <strong>v{rev.version}</strong> {rev.isPublished && <span className="badge ok">Đang dùng</span>}
                  <div className="hint">{new Date(rev.createdAt).toLocaleString('vi-VN')}{rev.note ? ` · ${rev.note}` : ''}</div>
                </div>
                <button className="btn sm" disabled={busy !== ''} onClick={() => restore(rev.version)}>Khôi phục</button>
              </div>
            ))}
          </section>
        </aside>
      </div>

      {toast && (
        <div className={`card pad toast alert ${toast.kind}`} role={toast.kind === 'err' ? 'alert' : 'status'}>
          {toast.text}
          <button className="btn sm" style={{ marginLeft: 10 }} onClick={() => setToast(null)}>Đóng</button>
        </div>
      )}
    </>
  );
}

function toMeta(t?: { title: string; slug: string; metaTitle: string | null; metaDescription: string | null }): Meta {
  return t ? { title: t.title, slug: t.slug, metaTitle: t.metaTitle ?? '', metaDescription: t.metaDescription ?? '' } : emptyMeta;
}

'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HtmlEditor } from '@/components/admin/HtmlEditor';
import { MediaPickerModal, thumb } from '@/components/admin/MediaLibrary';
import { LOCALES, api, type Locale, type ProjectDetail } from '@/lib/admin-api';
import { slugify } from '@/lib/slug';

type Tr = {
  slug: string; name: string; description: string; location: string; client: string;
  category: string; metaTitle: string; metaDescription: string;
};
type Milestone = { title: string; description: string; eventDate: string; mediaId: string | null; url: string | null };
type Img = { mediaId: string; url: string; caption: string };
type Status = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

const emptyTr: Tr = { slug: '', name: '', description: '', location: '', client: '', category: '', metaTitle: '', metaDescription: '' };

export default function ProjectEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';

  const [loaded, setLoaded] = useState(isNew);
  const [locale, setLocale] = useState<Locale>('vi');
  const [tr, setTr] = useState<Record<Locale, Tr>>({ vi: emptyTr, en: emptyTr });
  const [slugTouched, setSlugTouched] = useState<Record<Locale, boolean>>({ vi: false, en: false });
  const [status, setStatus] = useState<Status>('DRAFT');
  const [stage, setStage] = useState<'ONGOING' | 'COMPLETED'>('COMPLETED');
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [cover, setCover] = useState<{ id: string; url: string } | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [images, setImages] = useState<Img[]>([]);
  const [picker, setPicker] = useState<null | 'cover' | 'gallery' | number>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: 'err' | 'okay'; text: string } | null>(null);

  const touch = () => setDirty(true);

  useEffect(() => {
    if (isNew) return;
    api<ProjectDetail>(`/projects/${id}`).then((p) => {
      const pick = (l: Locale): Tr => {
        const t = p.translations.find((x) => x.locale === l);
        return t ? {
          slug: t.slug, name: t.name, description: t.description ?? '', location: t.location ?? '', client: t.client ?? '',
          category: t.category ?? '', metaTitle: t.metaTitle ?? '', metaDescription: t.metaDescription ?? '',
        } : emptyTr;
      };
      setTr({ vi: pick('vi'), en: pick('en') });
      setSlugTouched({ vi: true, en: true });
      setStatus(p.status);
      setStage(p.stage ?? 'COMPLETED');
      setFeatured(p.isFeatured);
      setSortOrder(p.sortOrder);
      setCover(p.coverImage ? { id: p.coverImage.id, url: p.coverImage.secureUrl } : null);
      setMilestones(p.milestones.map((m) => ({ title: m.title, description: m.description ?? '', eventDate: m.eventDate ? m.eventDate.slice(0, 10) : '', mediaId: m.media?.id ?? null, url: m.media?.secureUrl ?? null })));
      setImages(p.images.map((i) => ({ mediaId: i.media.id, url: i.media.secureUrl, caption: i.caption ?? '' })));
      setLoaded(true);
    }).catch((e) => setToast({ kind: 'err', text: e.message }));
  }, [id, isNew]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const set = (field: keyof Tr, value: string) => {
    setTr((current) => {
      const next = { ...current[locale], [field]: value };
      if (field === 'name' && !slugTouched[locale]) next.slug = slugify(value);
      return { ...current, [locale]: next };
    });
    if (field === 'slug') setSlugTouched((s) => ({ ...s, [locale]: true }));
    touch();
  };

  async function save() {
    setBusy(true);
    setToast(null);

    try {
      const translations = LOCALES.filter((l) => tr[l].name.trim() && tr[l].slug.trim()).map((l) => ({
        locale: l,
        slug: tr[l].slug.trim(),
        name: tr[l].name.trim(),
        description: tr[l].description,
        location: tr[l].location,
        client: tr[l].client,
        category: tr[l].category,
        metaTitle: tr[l].metaTitle,
        metaDescription: tr[l].metaDescription,
      }));

      if (!translations.some((t) => t.locale === 'vi')) throw new Error('Cần có tên và slug tiếng Việt');

      const body = {
        status, stage, isFeatured: featured, sortOrder: Number(sortOrder) || 0, coverImageId: cover?.id ?? null, translations,
        milestones: milestones.filter((m) => m.title.trim()).map((m) => ({
          title: m.title.trim(),
          ...(m.description.trim() ? { description: m.description.trim() } : {}),
          ...(m.eventDate ? { eventDate: m.eventDate } : {}),
          mediaId: m.mediaId,
        })),
        images: images.map((i) => ({ mediaId: i.mediaId, ...(i.caption.trim() ? { caption: i.caption.trim() } : {}) })),
      };

      if (isNew) {
        const created = await api<{ id: string }>('/projects', { method: 'POST', body });
        setDirty(false);
        window.location.href = `/admin/projects/${created.id}`;
        return;
      }

      await api(`/projects/${id}`, { method: 'PUT', body });
      setDirty(false);
      setToast({ kind: 'okay', text: 'Đã lưu dự án' });
      setTimeout(() => setToast(null), 3500);
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Không lưu được' });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm('Xóa hẳn dự án này? Không thể hoàn tác.')) return;
    try {
      await api(`/projects/${id}`, { method: 'DELETE' });
      setDirty(false);
      window.location.href = '/admin/projects';
    } catch (e) {
      setToast({ kind: 'err', text: e instanceof Error ? e.message : 'Không xóa được' });
    }
  }

  const move = <T,>(list: T[], index: number, dir: -1 | 1): T[] => {
    const next = [...list];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    return next;
  };

  if (!loaded) return <p className="muted">{toast ? toast.text : 'Đang tải…'}</p>;

  const t = tr[locale];

  return (
    <>
      <div className="head">
        <div>
          <Link href="/admin/projects" className="muted">← Danh sách dự án</Link>
          <h1 style={{ marginTop: 4 }}>{tr.vi.name || tr.en.name || 'Dự án mới'}</h1>
        </div>
        <div className="row">
          <div className="tabs" role="tablist" aria-label="Ngôn ngữ">
            {LOCALES.map((l) => <button key={l} role="tab" aria-selected={locale === l} onClick={() => setLocale(l)}>{l.toUpperCase()}</button>)}
          </div>
          <button className="btn primary" disabled={busy || (!dirty && !isNew)} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu dự án'}</button>
        </div>
      </div>

      <div className="editor">
        <div className="stack">
          <section className="card pad stack">
            <h2>Nội dung ({locale.toUpperCase()})</h2>
            {locale === 'en' && <div className="hint">Để trống tên và slug EN nếu chưa có bản tiếng Anh; dự án sẽ không hiện ở website tiếng Anh.</div>}
            <Text id="name" label="Tên dự án" value={t.name} onChange={(v) => set('name', v)} />
            <Text id="slug" label={`Slug (${locale.toUpperCase()})`} value={t.slug} onChange={(v) => set('slug', v)} hint="Chữ thường, số, dấu gạch ngang. Có hiệu lực ngay khi dự án đã xuất bản." />
            <div className="row" style={{ alignItems: 'start' }}>
              <div style={{ flex: 1, minWidth: 200 }}><Text id="category" label="Danh mục" value={t.category} onChange={(v) => set('category', v)} hint="Ví dụ: Dân dụng, Công nghiệp, Hạ tầng" /></div>
              <div style={{ flex: 1, minWidth: 200 }}><Text id="location" label="Địa điểm" value={t.location} onChange={(v) => set('location', v)} /></div>
              <div style={{ flex: 1, minWidth: 200 }}><Text id="client" label="Chủ đầu tư" value={t.client} onChange={(v) => set('client', v)} /></div>
            </div>
            <div className="field">
              <label htmlFor="desc">Mô tả</label>
              <HtmlEditor id="desc" rows={12} value={t.description} onChange={(v) => set('description', v)} />
              <span className="hint">Soạn bằng HTML (có thể chèn ảnh). Văn bản thuần không thẻ vẫn hiển thị đúng đoạn.</span>
            </div>
            <Text id="mt" label="Meta title (SEO)" value={t.metaTitle} onChange={(v) => set('metaTitle', v)} />
            <div className="field">
              <label htmlFor="md">Meta description (SEO)</label>
              <textarea id="md" value={t.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
            </div>
          </section>

          <section className="card pad stack">
            <h2>Thư viện ảnh ({images.length})</h2>
            <div className="media-grid">
              {images.map((image, index) => (
                <figure key={`${image.mediaId}-${index}`} className="media-item">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumb(image.url)} alt="" />
                  <figcaption>
                    <input className="input" type="text" placeholder="Chú thích" aria-label="Chú thích ảnh" value={image.caption}
                      onChange={(e) => { setImages(images.map((x, i) => (i === index ? { ...x, caption: e.target.value } : x))); touch(); }} />
                    <span className="row" style={{ gap: 4 }}>
                      <button type="button" className="btn sm" aria-label="Lên" disabled={index === 0} onClick={() => { setImages(move(images, index, -1)); touch(); }}>↑</button>
                      <button type="button" className="btn sm" aria-label="Xuống" disabled={index === images.length - 1} onClick={() => { setImages(move(images, index, 1)); touch(); }}>↓</button>
                      <button type="button" className="btn sm danger" onClick={() => { setImages(images.filter((_, i) => i !== index)); touch(); }}>Bỏ</button>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <div><button type="button" className="btn" onClick={() => setPicker('gallery')}>+ Thêm ảnh</button></div>
          </section>

          <section className="card pad stack">
            <h2>Mốc thời gian ({milestones.length})</h2>
            {milestones.map((m, index) => (
              <div className="list-item" key={index}>
                <div className="row between">
                  <strong>Mốc {index + 1}</strong>
                  <span className="row" style={{ gap: 4 }}>
                    <button type="button" className="btn sm" aria-label="Lên" disabled={index === 0} onClick={() => { setMilestones(move(milestones, index, -1)); touch(); }}>↑</button>
                    <button type="button" className="btn sm" aria-label="Xuống" disabled={index === milestones.length - 1} onClick={() => { setMilestones(move(milestones, index, 1)); touch(); }}>↓</button>
                    <button type="button" className="btn sm danger" onClick={() => { setMilestones(milestones.filter((_, i) => i !== index)); touch(); }}>Xóa</button>
                  </span>
                </div>
                <div className="row" style={{ alignItems: 'start' }}>
                  <div style={{ flex: 2, minWidth: 200 }}>
                    <Text id={`mt${index}`} label="Tiêu đề" value={m.title} onChange={(v) => { setMilestones(milestones.map((x, i) => (i === index ? { ...x, title: v } : x))); touch(); }} />
                  </div>
                  <div className="field" style={{ flex: 1, minWidth: 160 }}>
                    <label htmlFor={`md${index}`}>Ngày</label>
                    <input id={`md${index}`} type="text" placeholder="YYYY-MM-DD" value={m.eventDate}
                      onChange={(e) => { setMilestones(milestones.map((x, i) => (i === index ? { ...x, eventDate: e.target.value } : x))); touch(); }} />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor={`mdesc${index}`}>Mô tả</label>
                  <textarea id={`mdesc${index}`} style={{ minHeight: 60 }} value={m.description}
                    onChange={(e) => { setMilestones(milestones.map((x, i) => (i === index ? { ...x, description: e.target.value } : x))); touch(); }} />
                </div>
                <div className="field">
                  <label>Ảnh của mốc</label>
                  <span className="row" style={{ gap: 8, alignItems: 'center' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {m.url && <img className="thumb-preview" style={{ width: 96, height: 72, objectFit: 'cover' }} src={thumb(m.url)} alt="" />}
                    <button type="button" className="btn sm" onClick={() => setPicker(index)}>{m.url ? 'Đổi ảnh' : 'Thêm ảnh'}</button>
                    {m.url && <button type="button" className="btn sm danger" onClick={() => { setMilestones(milestones.map((x, i) => (i === index ? { ...x, mediaId: null, url: null } : x))); touch(); }}>Bỏ ảnh</button>}
                  </span>
                </div>
              </div>
            ))}
            <div><button type="button" className="btn sm" onClick={() => { setMilestones([...milestones, { title: '', description: '', eventDate: '', mediaId: null, url: null }]); touch(); }}>+ Thêm mốc</button></div>
            <span className="hint">Mốc thời gian dùng chung cho cả hai ngôn ngữ.</span>
          </section>
        </div>

        <aside className="stack" style={{ position: 'sticky', top: 16 }}>
          <section className="card pad stack">
            <h2>Hiển thị</h2>
            <div className="field">
              <label htmlFor="status">Trạng thái</label>
              <select id="status" value={status} onChange={(e) => { setStatus(e.target.value as Status); touch(); }}>
                <option value="DRAFT">Nháp (không hiện ở website)</option>
                <option value="PUBLISHED">Đã xuất bản</option>
                <option value="ARCHIVED">Lưu trữ</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="stage">Tình trạng dự án</label>
              <select id="stage" value={stage} onChange={(e) => { setStage(e.target.value as 'ONGOING' | 'COMPLETED'); touch(); }}>
                <option value="ONGOING">Đang thực hiện</option>
                <option value="COMPLETED">Đã thực hiện</option>
              </select>
              <span className="hint">Dùng để lọc “Đang thực hiện / Đã thực hiện” ở trang Dự án.</span>
            </div>
            <label className="check"><input type="checkbox" checked={featured} onChange={(e) => { setFeatured(e.target.checked); touch(); }} /> Dự án nổi bật</label>
            <div className="field">
              <label htmlFor="sort">Thứ tự (số nhỏ hiện trước)</label>
              <input id="sort" type="number" value={sortOrder} onChange={(e) => { setSortOrder(Number(e.target.value)); touch(); }} />
            </div>
            {!isNew && <button className="btn danger" onClick={remove}>Xóa dự án</button>}
          </section>

          <section className="card pad stack">
            <h2>Ảnh bìa</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cover && <img className="thumb-preview" style={{ width: '100%' }} src={thumb(cover.url)} alt="" />}
            <span className="row" style={{ gap: 6 }}>
              <button type="button" className="btn sm" onClick={() => setPicker('cover')}>{cover ? 'Đổi ảnh' : 'Chọn ảnh'}</button>
              {cover && <button type="button" className="btn sm danger" onClick={() => { setCover(null); touch(); }}>Bỏ ảnh</button>}
            </span>
          </section>
        </aside>
      </div>

      {picker !== null && (
        <MediaPickerModal onClose={() => setPicker(null)} onPick={(item) => {
          if (typeof picker === 'number') setMilestones((list) => list.map((x, i) => (i === picker ? { ...x, mediaId: item.id, url: item.secureUrl } : x)));
          else if (picker === 'cover') setCover({ id: item.id, url: item.secureUrl });
          else setImages((list) => [...list, { mediaId: item.id, url: item.secureUrl, caption: '' }]);
          setPicker(null);
          touch();
        }} />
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

function Text({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { thumb } from '@/components/admin/MediaLibrary';
import { api, type ProjectListItem } from '@/lib/admin-api';

const STATUS: Record<string, string> = { DRAFT: 'Nháp', PUBLISHED: 'Đã xuất bản', ARCHIVED: 'Lưu trữ' };

export default function ProjectsList() {
  const [items, setItems] = useState<ProjectListItem[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams({ limit: '100' });
      if (search.trim()) params.set('search', search.trim());
      api<{ items: ProjectListItem[] }>(`/projects?${params}`).then((d) => setItems(d.items)).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <>
      <div className="head">
        <h1>Dự án</h1>
        <Link className="btn primary" href="/admin/projects/new">+ Thêm dự án</Link>
      </div>
      <input className="input" style={{ maxWidth: 320, marginBottom: 14 }} type="text" placeholder="Tìm theo tên hoặc slug…"
        aria-label="Tìm dự án" value={search} onChange={(e) => setSearch(e.target.value)} />
      {error && <div className="alert err">{error}</div>}

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="list">
          <thead><tr><th style={{ width: 84 }}>Ảnh</th><th>Dự án</th><th>Danh mục</th><th>Trạng thái</th><th /></tr></thead>
          <tbody>
            {items?.map((project) => {
              const vi = project.translations.find((t) => t.locale === 'vi');
              const en = project.translations.find((t) => t.locale === 'en');
              return (
                <tr key={project.id}>
                  <td>
                    {project.coverImage
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img className="thumb-preview" style={{ width: 72 }} src={thumb(project.coverImage.secureUrl)} alt="" />
                      : <span className="muted">—</span>}
                  </td>
                  <td>
                    <Link href={`/admin/projects/${project.id}`} style={{ fontWeight: 600 }}>{vi?.name ?? en?.name ?? '(chưa có tên)'}</Link>
                    {project.isFeatured && <span className="badge warn" style={{ marginLeft: 8 }}>Nổi bật</span>}
                    <span className="badge" style={{ marginLeft: 8 }}>{project.stage === 'ONGOING' ? 'Đang thực hiện' : 'Đã thực hiện'}</span>
                    <div className="hint">{vi?.location ?? ''}{en ? ' · có bản EN' : ''}</div>
                  </td>
                  <td className="muted">{vi?.category ?? '—'}</td>
                  <td><span className={`badge ${project.status === 'PUBLISHED' ? 'ok' : ''}`}>{STATUS[project.status]}</span></td>
                  <td><Link className="btn sm" href={`/admin/projects/${project.id}`}>Sửa</Link></td>
                </tr>
              );
            })}
            {items?.length === 0 && <tr><td colSpan={5} className="muted">Chưa có dự án nào.</td></tr>}
            {!items && !error && <tr><td colSpan={5} className="muted">Đang tải…</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

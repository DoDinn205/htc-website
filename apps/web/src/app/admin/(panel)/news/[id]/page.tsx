'use client';

import { ContentEditor, type EditorConfig } from '@/components/admin/ContentEditor';

const config: EditorConfig = {
  endpoint: '/news', listHref: '/admin/news', backLabel: '← Danh sách bài viết', newTitle: 'Bài viết mới',
  titleKey: 'title', deleteConfirm: 'Xóa hẳn bài viết này? Không thể hoàn tác.',
  viewPath: (t) => `/vi/tin-tuc/${t.slug}`,
  localeFields: [
    { key: 'title', label: 'Tiêu đề', kind: 'text', required: true },
    { key: 'slug', label: 'Slug', kind: 'slug', required: true },
    { key: 'excerpt', label: 'Tóm tắt', kind: 'area', hint: 'Hiện ở danh sách tin (tối đa 1000 ký tự).' },
    { key: 'content', label: 'Nội dung', kind: 'rich', required: true },
    { key: 'metaTitle', label: 'Meta title (SEO)', kind: 'text' },
    { key: 'metaDescription', label: 'Meta description (SEO)', kind: 'area' },
  ],
  sharedFields: [
    { key: 'status', label: 'Trạng thái', kind: 'status' },
    {
      key: 'topics', label: 'Mục tin (chọn một hoặc nhiều)', kind: 'multiselect', defaultValue: 'COMPANY',
      options: [{ value: 'COMPANY', label: 'Tin công ty' }, { value: 'PROJECT', label: 'Tin công trình' }, { value: 'MARKET', label: 'Tin thị trường' }],
    },
    { key: 'publishedAt', label: 'Ngày đăng', kind: 'datetime', hint: 'Bỏ trống: lấy lúc xuất bản. Đặt ngày tương lai để hẹn giờ hiển thị.' },
    { key: 'coverImage', label: 'Ảnh bìa', kind: 'image' },
    { key: 'images', label: 'Thư viện ảnh bài viết', kind: 'gallery', hint: 'Thêm nhiều ảnh, mỗi ảnh một chú thích; hiện bên dưới nội dung bài.' },
  ],
};

export default function NewsEditor() {
  return <ContentEditor config={config} />;
}

'use client';

import { ContentEditor, type EditorConfig } from '@/components/admin/ContentEditor';

const config: EditorConfig = {
  endpoint: '/news', listHref: '/admin/news', backLabel: '← Danh sách bài viết', newTitle: 'Bài viết mới',
  titleKey: 'title', deleteConfirm: 'Xóa hẳn bài viết này? Không thể hoàn tác.',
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
    { key: 'publishedAt', label: 'Ngày đăng', kind: 'datetime', hint: 'Bỏ trống: lấy lúc xuất bản. Đặt ngày tương lai để hẹn giờ hiển thị.' },
    { key: 'coverImage', label: 'Ảnh bìa', kind: 'image' },
  ],
};

export default function NewsEditor() {
  return <ContentEditor config={config} />;
}

'use client';

import { ContentEditor, type EditorConfig } from '@/components/admin/ContentEditor';

const config: EditorConfig = {
  endpoint: '/services', listHref: '/admin/services', backLabel: '← Danh sách dịch vụ', newTitle: 'Dịch vụ mới',
  viewPath: (t) => `/vi/dich-vu/${t.slug}`,
  titleKey: 'name', deleteConfirm: 'Xóa hẳn dịch vụ này? Không thể hoàn tác.',
  localeFields: [
    { key: 'name', label: 'Tên dịch vụ', kind: 'text', required: true },
    { key: 'slug', label: 'Slug', kind: 'slug', required: true },
    { key: 'summary', label: 'Tóm tắt', kind: 'area', hint: 'Hiện ở danh sách dịch vụ (tối đa 1000 ký tự).' },
    { key: 'description', label: 'Mô tả chi tiết', kind: 'area', hint: 'Văn bản thuần; dòng trống tách đoạn.' },
  ],
  sharedFields: [
    { key: 'status', label: 'Trạng thái', kind: 'status' },
    { key: 'sortOrder', label: 'Thứ tự (số nhỏ hiện trước)', kind: 'number' },
  ],
};

export default function ServiceEditor() {
  return <ContentEditor config={config} />;
}

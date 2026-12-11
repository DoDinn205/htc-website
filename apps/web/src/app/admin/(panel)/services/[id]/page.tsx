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
    { key: 'description', label: 'Mô tả chi tiết', kind: 'rich', hint: 'Soạn bằng HTML; dùng nút “Chèn ảnh” để đặt ảnh vào đúng vị trí. Văn bản thuần (không thẻ) vẫn hiển thị bình thường.' },
  ],
  sharedFields: [
    { key: 'status', label: 'Trạng thái', kind: 'status' },
    { key: 'sortOrder', label: 'Thứ tự (số nhỏ hiện trước)', kind: 'number' },
    { key: 'coverImage', label: 'Ảnh đại diện dịch vụ', kind: 'image' },
    { key: 'images', label: 'Thư viện ảnh dịch vụ', kind: 'gallery', hint: 'Mỗi ảnh có thể kèm chú thích; hiện bên dưới mô tả.' },
  ],
};

export default function ServiceEditor() {
  return <ContentEditor config={config} />;
}

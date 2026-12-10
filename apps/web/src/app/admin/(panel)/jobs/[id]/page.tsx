'use client';

import { ContentEditor, type EditorConfig } from '@/components/admin/ContentEditor';

const config: EditorConfig = {
  endpoint: '/jobs', listHref: '/admin/jobs', backLabel: '← Danh sách tuyển dụng', newTitle: 'Tin tuyển dụng mới',
  titleKey: 'title', deleteConfirm: 'Xóa hẳn tin tuyển dụng này? Không thể hoàn tác.',
  viewPath: (t) => `/vi/tuyen-dung/${t.slug}`,
  localeFields: [
    { key: 'title', label: 'Vị trí tuyển dụng', kind: 'text', required: true },
    { key: 'slug', label: 'Slug', kind: 'slug', required: true },
    { key: 'department', label: 'Phòng ban', kind: 'text', inline: true },
    { key: 'location', label: 'Địa điểm', kind: 'text', inline: true },
    { key: 'employmentType', label: 'Hình thức', kind: 'text', inline: true, hint: 'Ví dụ: Toàn thời gian' },
    { key: 'description', label: 'Mô tả công việc & cách thức ứng tuyển', kind: 'rich', required: true,
      hint: 'Website không nhận hồ sơ trực tuyến: hãy ghi rõ email hoặc địa chỉ nhận hồ sơ trong mô tả.' },
  ],
  sharedFields: [
    { key: 'status', label: 'Trạng thái', kind: 'status' },
    { key: 'expiresAt', label: 'Hạn nộp hồ sơ', kind: 'date', hint: 'Tin vẫn hiển thị hết ngày này (giờ Việt Nam), sau đó tự ẩn khỏi website. Bỏ trống: không giới hạn.' },
  ],
};

export default function JobEditor() {
  return <ContentEditor config={config} />;
}

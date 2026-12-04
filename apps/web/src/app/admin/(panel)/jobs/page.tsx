'use client';

import { ContentList } from '@/components/admin/ContentList';

export default function JobsList() {
  return <ContentList config={{
    title: 'Tuyển dụng', endpoint: '/jobs', basePath: '/admin/jobs', addLabel: '+ Đăng tin tuyển dụng', titleKey: 'title',
    sub: (item) => (item.expiresAt ? `Hạn ${new Date(String(item.expiresAt)).toLocaleDateString('vi-VN')}` : 'Không giới hạn hạn nộp'),
    empty: 'Chưa có tin tuyển dụng nào.',
  }} />;
}

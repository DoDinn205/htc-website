'use client';

import { ContentList } from '@/components/admin/ContentList';

export default function ServicesList() {
  return <ContentList config={{
    title: 'Dịch vụ', endpoint: '/services', basePath: '/admin/services', addLabel: '+ Thêm dịch vụ', titleKey: 'name',
    sub: (item) => `Thứ tự ${String(item.sortOrder ?? 0)}`, empty: 'Chưa có dịch vụ nào.',
  }} />;
}

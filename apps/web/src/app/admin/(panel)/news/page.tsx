'use client';

import { ContentList } from '@/components/admin/ContentList';

const TOPIC: Record<string, string> = { COMPANY: 'Tin công ty', PROJECT: 'Tin công trình', MARKET: 'Tin thị trường' };

export default function NewsList() {
  return <ContentList config={{
    title: 'Tin tức', endpoint: '/news', basePath: '/admin/news', addLabel: '+ Viết bài', titleKey: 'title',
    sub: (item) => `${((item.topics as string[] | undefined) ?? ['COMPANY']).map((t) => TOPIC[t] ?? t).join(', ')} · ${item.publishedAt ? `Đăng ${new Date(String(item.publishedAt)).toLocaleString('vi-VN')}` : 'Chưa có ngày đăng'}`,
    empty: 'Chưa có bài viết nào.',
  }} />;
}

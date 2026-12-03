import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Inter } from 'next/font/google';
import './admin.css';

const display = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});
const body = Inter({ subsets: ['latin', 'vietnamese'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: 'HTC Admin',
  robots: { index: false, follow: false },
};

// Chạy trước khi vẽ giao diện để không bị nháy sáng/tối. localStorage có thể bị chặn nên bọc try/catch.
const themeScript = `try{var t=localStorage.getItem('htc-admin-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}`;

// Layout gốc riêng của khu vực quản trị (tách khỏi layout website công khai).
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

import { NextResponse, type NextRequest } from 'next/server';

const locales = ['vi', 'en'];

// Mọi đường dẫn đều có tiền tố ngôn ngữ: "/" -> "/vi" (hoặc "/en" nếu trình duyệt ưu tiên tiếng Anh).
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split('/')[1];

  if (locales.includes(first)) return NextResponse.next();

  const preferred = request.headers.get('accept-language')?.split(',')[0] ?? '';
  const locale = /^en/i.test(preferred) ? 'en' : 'vi';

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;

  return NextResponse.redirect(url);
}

export const config = {
  // Bỏ qua tài nguyên tĩnh (có dấu chấm), _next và API
  matcher: ['/((?!_next|api|admin|backend|.*\\..*).*)'],
};

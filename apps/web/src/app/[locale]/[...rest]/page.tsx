import { notFound } from 'next/navigation';

// Các đường dẫn nhiều cấp chưa có module tương ứng (ví dụ /vi/du-an/ten-du-an) hiển thị trang 404 của website.
export default function UnknownPath() {
  notFound();
}

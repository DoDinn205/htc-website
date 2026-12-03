/** Ảnh Cloudinary tự chọn định dạng và chất lượng phù hợp (WebP/AVIF) để trang nhẹ hơn. Ảnh khác giữ nguyên. */
export function optimizeImage(url: string, width?: number): string {
  if (!url.startsWith('https://res.cloudinary.com/') || !url.includes('/upload/')) return url;

  const transform = `f_auto,q_auto${width ? `,w_${width}` : ''}`;

  return url.replace('/upload/', `/upload/${transform}/`);
}

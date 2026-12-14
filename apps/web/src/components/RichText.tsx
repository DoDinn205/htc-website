const looksLikeHtml = (value: string) => /<[a-z][\s\S]*>/i.test(value);

/** Hiển thị nội dung do admin soạn: HTML (đã được API lọc) hoặc văn bản thuần tách đoạn bằng dòng trống. */
export function RichText({ html, className = 'prose' }: { html: string; className?: string }) {
  if (looksLikeHtml(html)) {
    // Đã được lọc bằng allow-list (sanitize-html) ở server trước khi lưu.
    return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return (
    <div className={className}>
      {html.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
    </div>
  );
}

type GalleryImage = { id: string; caption: string | null; url: string; alt: string | null };

/** Thư viện ảnh, mỗi ảnh có chú thích riêng (figure/figcaption). */
export function CaptionedGallery({ images, optimize }: { images: GalleryImage[]; optimize: (url: string) => string }) {
  if (images.length === 0) return null;

  return (
    <div className="captioned-gallery">
      {images.map((image) => (
        <figure key={image.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={optimize(image.url)} alt={image.alt ?? image.caption ?? ''} loading="lazy" />
          {image.caption ? <figcaption>{image.caption}</figcaption> : null}
        </figure>
      ))}
    </div>
  );
}

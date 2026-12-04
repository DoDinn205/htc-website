// Dữ liệu có cấu trúc (schema.org). "<" được thoát để nội dung không thể đóng thẻ script sớm.
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

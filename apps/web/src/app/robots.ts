import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/url';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/backend', '/vi/preview/', '/en/preview/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

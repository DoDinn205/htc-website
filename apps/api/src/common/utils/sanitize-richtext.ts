import sanitizeHtml = require('sanitize-html');

const ALLOWED_SCHEMES = ['http', 'https', 'mailto', 'tel'];

/**
 * Allow-list sanitizer for `richtext` fields. Runs on the server before content is
 * stored, so the public site never receives scripts, event handlers or javascript: URLs.
 */
export function sanitizeRichText(html: string): string {
    return sanitizeHtml(html, {
        allowedTags: [
            'p',
            'br',
            'strong',
            'b',
            'em',
            'i',
            'u',
            's',
            'ul',
            'ol',
            'li',
            'h2',
            'h3',
            'h4',
            'blockquote',
            'a',
            'img',
            'figure',
            'figcaption',
            'hr',
        ],
        allowedAttributes: {
            a: ['href', 'target', 'rel'],
            img: ['src', 'alt', 'width', 'height'],
        },
        allowedSchemes: ALLOWED_SCHEMES,
        allowedSchemesByTag: { img: ['https'] },
        allowProtocolRelative: false,
        transformTags: {
            a: (tagName, attribs) => ({
                tagName,
                attribs: {
                    ...attribs,
                    ...(attribs.target === '_blank'
                        ? { rel: 'noopener noreferrer' }
                        : {}),
                },
            }),
        },
    });
}

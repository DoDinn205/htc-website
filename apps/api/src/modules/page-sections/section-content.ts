import { BadRequestException } from '@nestjs/common';
import { sanitizeRichText } from '../../common/utils/sanitize-richtext';

export type SectionFieldType =
    | 'text'
    | 'textarea'
    | 'richtext'
    | 'image'
    | 'url'
    | 'number'
    | 'boolean'
    | 'select'
    | 'list';

export type SectionField = {
    key: string;
    label: string;
    type: SectionFieldType;
    required?: boolean;
    options?: string[];
    /** Only for type "list": fields of each repeated item (a list inside an item is allowed, up to two levels). */
    itemFields?: SectionField[];
    /** Only for type "list": maximum number of items (default 20). */
    maxItems?: number;
};

export type SectionTemplateSchema = {
    version?: number;
    fields: SectionField[];
};

const MAX_TEXT_LENGTH = 500;
const MAX_TEXTAREA_LENGTH = 5_000;
const MAX_RICHTEXT_LENGTH = 50_000;
const MAX_URL_LENGTH = 2_048;
const DEFAULT_MAX_LIST_ITEMS = 20;

function isEmpty(value: unknown): boolean {
    return value === undefined || value === null || value === '';
}

/** Allows https/http, mailto, tel, site-relative paths and in-page anchors. Blocks javascript:, data: etc. */
function isSafeUrl(value: string): boolean {
    const trimmed = value.trim();

    if (trimmed === '') {
        return true;
    }

    if (trimmed.startsWith('//')) {
        return false;
    }

    return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed);
}

function fail(path: string, reason: string): never {
    throw new BadRequestException(`Trường "${path}" ${reason}`);
}

function normalizeValue(field: SectionField, value: unknown, path: string): unknown {
    switch (field.type) {
        case 'text': {
            if (typeof value !== 'string') fail(path, 'không đúng kiểu dữ liệu');
            if (value.length > MAX_TEXT_LENGTH) fail(path, `vượt quá ${MAX_TEXT_LENGTH} ký tự`);
            return value;
        }

        case 'textarea': {
            if (typeof value !== 'string') fail(path, 'không đúng kiểu dữ liệu');
            if (value.length > MAX_TEXTAREA_LENGTH) fail(path, `vượt quá ${MAX_TEXTAREA_LENGTH} ký tự`);
            return value;
        }

        case 'richtext': {
            if (typeof value !== 'string') fail(path, 'không đúng kiểu dữ liệu');
            if (value.length > MAX_RICHTEXT_LENGTH) fail(path, `vượt quá ${MAX_RICHTEXT_LENGTH} ký tự`);
            return sanitizeRichText(value);
        }

        case 'image':
        case 'url': {
            if (typeof value !== 'string') fail(path, 'không đúng kiểu dữ liệu');
            if (value.length > MAX_URL_LENGTH) fail(path, 'quá dài');
            if (!isSafeUrl(value)) fail(path, 'chứa đường dẫn không hợp lệ');
            return value.trim();
        }

        case 'number': {
            if (typeof value !== 'number' || !Number.isFinite(value)) {
                fail(path, 'không đúng kiểu dữ liệu');
            }
            return value;
        }

        case 'boolean': {
            if (typeof value !== 'boolean') fail(path, 'không đúng kiểu dữ liệu');
            return value;
        }

        case 'select': {
            if (
                typeof value !== 'string' ||
                !Array.isArray(field.options) ||
                !field.options.includes(value)
            ) {
                fail(path, 'không nằm trong danh sách lựa chọn');
            }
            return value;
        }

        case 'list': {
            if (!Array.isArray(value)) fail(path, 'phải là một danh sách');

            const maxItems = field.maxItems ?? DEFAULT_MAX_LIST_ITEMS;

            if (value.length > maxItems) fail(path, `chỉ được tối đa ${maxItems} mục`);

            const itemFields = field.itemFields ?? [];

            return value.map((item, index) => {
                if (typeof item !== 'object' || item === null || Array.isArray(item)) {
                    fail(`${path}[${index}]`, 'phải là một đối tượng');
                }

                return normalizeObject(
                    item as Record<string, unknown>,
                    itemFields,
                    `${path}[${index}]`,
                );
            });
        }

        default:
            return fail(path, 'có kiểu dữ liệu không được hỗ trợ');
    }
}

function normalizeObject(
    content: Record<string, unknown>,
    fields: SectionField[],
    parentPath: string,
): Record<string, unknown> {
    const allowedKeys = new Set(fields.map((field) => field.key));

    // Không cho phép gửi field không tồn tại trong template
    for (const key of Object.keys(content)) {
        if (!allowedKeys.has(key)) {
            throw new BadRequestException(
                `Trường "${parentPath ? `${parentPath}.${key}` : key}" không tồn tại trong template`,
            );
        }
    }

    const result: Record<string, unknown> = {};

    for (const field of fields) {
        const path = parentPath ? `${parentPath}.${field.key}` : field.key;
        const value = content[field.key];

        if (isEmpty(value)) {
            if (field.required) {
                throw new BadRequestException(`Trường "${path}" là bắt buộc`);
            }

            continue;
        }

        const normalized = normalizeValue(field, value, path);

        if (
            field.type === 'list' &&
            field.required &&
            (normalized as unknown[]).length === 0
        ) {
            throw new BadRequestException(`Trường "${path}" cần ít nhất một mục`);
        }

        result[field.key] = normalized;
    }

    return result;
}

/**
 * Validates `content` against the template schema and returns the normalized copy
 * (richtext sanitized, URLs checked). Always store the returned value, never the input.
 */
export function normalizeSectionContent(
    content: Record<string, unknown>,
    schema: SectionTemplateSchema,
): Record<string, unknown> {
    return normalizeObject(content, schema.fields, '');
}

import { ConflictException } from '@nestjs/common';

// Slug là duy nhất trong từng ngôn ngữ: vi phạm ràng buộc (P2002) được báo bằng thông điệp dễ hiểu.
export function rethrowSlugConflict(error: unknown): never {
    if (
        typeof error === 'object' &&
        error !== null &&
        (error as { code?: string }).code === 'P2002'
    ) {
        throw new ConflictException('Slug đã được nội dung khác dùng trong cùng ngôn ngữ');
    }

    throw error;
}

export function paginate(total: number, page: number, limit: number) {
    return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

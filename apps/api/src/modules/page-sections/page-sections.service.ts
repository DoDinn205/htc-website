import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
    lockPage,
    markDraftChanged,
} from '../pages/page-revision.helper';

import { CreatePageSectionDto } from './dto/create-page-section.dto';
import { UpdatePageSectionDto } from './dto/update-page-section.dto';
import { UpdateSectionOrderDto } from './dto/update-section-order.dto';
import {
    SectionTemplateSchema,
    normalizeSectionContent,
} from './section-content';

// Mọi thao tác ở đây chỉ thay đổi bản nháp (working copy) của trang.
// Nội dung chỉ lên website công khai khi gọi POST /pages/:id/publish.
@Injectable()
export class PageSectionsService {
    constructor(private readonly prisma: PrismaService) { }

    // ==========================================
    // 1. LẤY DANH SÁCH SECTION CỦA MỘT PAGE
    // ==========================================

    async findAll(pageId: string) {
        const page = await this.prisma.page.findFirst({
            where: {
                id: pageId,
                deletedAt: null,
            },
            select: { id: true },
        });

        if (!page) {
            throw new NotFoundException('Không tìm thấy trang');
        }

        return this.prisma.pageSection.findMany({
            where: { pageId },
            orderBy: { sortOrder: 'asc' },
            include: {
                template: true,
                translations: true,
            },
        });
    }

    // ==========================================
    // 2. LẤY CHI TIẾT SECTION
    // ==========================================

    async findOne(id: string) {
        const section = await this.prisma.pageSection.findUnique({
            where: { id },
            include: {
                page: {
                    select: {
                        id: true,
                        status: true,
                        translations: { select: { locale: true, slug: true } },
                    },
                },
                template: true,
                translations: true,
            },
        });

        if (!section) {
            throw new NotFoundException('Không tìm thấy section');
        }

        return section;
    }

    // ==========================================
    // 3. TẠO SECTION MỚI
    // ==========================================

    async create(
        dto: CreatePageSectionDto,
        userId: string,
        ipAddress?: string,
    ) {
        this.validateTranslations(dto.translations);

        return this.prisma.$transaction(async (tx) => {
            await lockPage(tx, dto.pageId);

            const page = await tx.page.findFirst({
                where: {
                    id: dto.pageId,
                    deletedAt: null,
                },
                select: { id: true },
            });

            if (!page) {
                throw new NotFoundException('Không tìm thấy trang');
            }

            const template = await this.getAndValidateTemplate(
                tx,
                dto.templateId,
                dto.type,
            );

            // Lưu bản đã được kiểm tra và làm sạch, không lưu dữ liệu thô
            const translations = dto.translations.map((translation) => ({
                locale: translation.locale,
                content: normalizeSectionContent(
                    translation.content,
                    template.schema,
                ),
            }));

            const section = await tx.pageSection.create({
                data: {
                    pageId: dto.pageId,
                    templateId: dto.templateId,
                    type: dto.type,
                    sortOrder: dto.sortOrder ?? 0,
                    isVisible: dto.isVisible ?? true,
                    settings: dto.settings as
                        | Prisma.InputJsonValue
                        | undefined,
                    translations: {
                        create: translations.map((translation) => ({
                            locale: translation.locale,
                            content: translation.content as Prisma.InputJsonValue,
                        })),
                    },
                },
                include: {
                    template: true,
                    translations: true,
                },
            });

            await markDraftChanged(tx, dto.pageId);

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'CREATE',
                    entityType: 'PAGE_SECTION',
                    entityId: section.id,
                    ipAddress,
                    details: {
                        pageId: dto.pageId,
                        type: section.type,
                        templateId: section.templateId,
                    },
                },
            });

            return section;
        });
    }

    // ==========================================
    // 4. CẬP NHẬT SECTION
    // ==========================================

    async update(
        id: string,
        dto: UpdatePageSectionDto,
        userId: string,
        ipAddress?: string,
    ) {
        if (dto.translations) {
            this.validateTranslations(dto.translations);
        }

        return this.prisma.$transaction(async (tx) => {
            const located = await tx.pageSection.findUnique({
                where: { id },
                select: { pageId: true },
            });

            if (!located) {
                throw new NotFoundException('Không tìm thấy section');
            }

            await lockPage(tx, located.pageId);

            const existing = await tx.pageSection.findUnique({
                where: { id },
                include: {
                    translations: true,
                    template: true,
                },
            });

            if (!existing) {
                throw new NotFoundException('Không tìm thấy section');
            }

            const nextType = dto.type ?? existing.type;

            let normalizedTranslations:
                | { locale: 'vi' | 'en'; content: Record<string, unknown> }[]
                | undefined;

            if (dto.translations || dto.type !== undefined) {
                if (!existing.templateId) {
                    throw new BadRequestException(
                        'Section chưa gắn template nên không thể chỉnh nội dung. Hãy xóa và tạo lại section từ một template.',
                    );
                }

                const template = await this.getAndValidateTemplate(
                    tx,
                    existing.templateId,
                    nextType,
                );

                if (dto.translations) {
                    normalizedTranslations = dto.translations.map(
                        (translation) => ({
                            locale: translation.locale,
                            content: normalizeSectionContent(
                                translation.content,
                                template.schema,
                            ),
                        }),
                    );
                }
            }

            await tx.pageSection.update({
                where: { id },
                data: {
                    ...(dto.type !== undefined ? { type: dto.type } : {}),
                    ...(dto.sortOrder !== undefined
                        ? { sortOrder: dto.sortOrder }
                        : {}),
                    ...(dto.isVisible !== undefined
                        ? { isVisible: dto.isVisible }
                        : {}),
                    ...(dto.settings !== undefined
                        ? {
                            settings: dto.settings as Prisma.InputJsonValue,
                        }
                        : {}),
                },
            });

            // Cập nhật hoặc tạo bản dịch theo locale.
            // Những locale không gửi lên vẫn được giữ nguyên.
            if (normalizedTranslations) {
                for (const translation of normalizedTranslations) {
                    await tx.pageSectionTranslation.upsert({
                        where: {
                            sectionId_locale: {
                                sectionId: id,
                                locale: translation.locale,
                            },
                        },
                        create: {
                            sectionId: id,
                            locale: translation.locale,
                            content: translation.content as Prisma.InputJsonValue,
                        },
                        update: {
                            content: translation.content as Prisma.InputJsonValue,
                        },
                    });
                }
            }

            const result = await tx.pageSection.findUniqueOrThrow({
                where: { id },
                include: {
                    template: true,
                    translations: true,
                },
            });

            await markDraftChanged(tx, existing.pageId);

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'UPDATE',
                    entityType: 'PAGE_SECTION',
                    entityId: id,
                    ipAddress,
                    details: {
                        pageId: existing.pageId,
                        before: {
                            type: existing.type,
                            sortOrder: existing.sortOrder,
                            isVisible: existing.isVisible,
                        },
                        after: {
                            type: result.type,
                            sortOrder: result.sortOrder,
                            isVisible: result.isVisible,
                        },
                    },
                },
            });

            return result;
        });
    }

    // ==========================================
    // 5. SẮP XẾP SECTION
    // ==========================================

    async updateOrder(
        pageId: string,
        dto: UpdateSectionOrderDto,
        userId: string,
        ipAddress?: string,
    ) {
        const ids = dto.items.map((item) => item.id);
        const sortOrders = dto.items.map((item) => item.sortOrder);

        if (new Set(ids).size !== ids.length) {
            throw new BadRequestException(
                'Danh sách section không được chứa ID trùng nhau',
            );
        }

        if (new Set(sortOrders).size !== sortOrders.length) {
            throw new BadRequestException(
                'Thứ tự section không được trùng nhau',
            );
        }

        return this.prisma.$transaction(async (tx) => {
            await lockPage(tx, pageId);

            const page = await tx.page.findFirst({
                where: {
                    id: pageId,
                    deletedAt: null,
                },
                select: { id: true },
            });

            if (!page) {
                throw new NotFoundException('Không tìm thấy trang');
            }

            const sections = await tx.pageSection.findMany({
                where: {
                    pageId,
                    id: { in: ids },
                },
                select: { id: true },
            });

            if (sections.length !== ids.length) {
                throw new BadRequestException(
                    'Một hoặc nhiều section không thuộc trang này hoặc không tồn tại',
                );
            }

            for (const item of dto.items) {
                await tx.pageSection.update({
                    where: { id: item.id },
                    data: { sortOrder: item.sortOrder },
                });
            }

            await markDraftChanged(tx, pageId);

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'REORDER',
                    entityType: 'PAGE_SECTION',
                    entityId: pageId,
                    ipAddress,
                    details: {
                        pageId,
                        items: dto.items.map((item) => ({
                            id: item.id,
                            sortOrder: item.sortOrder,
                        })),
                    } as Prisma.InputJsonValue,
                },
            });

            return tx.pageSection.findMany({
                where: { pageId },
                orderBy: { sortOrder: 'asc' },
                include: {
                    translations: true,
                    template: true,
                },
            });
        });
    }

    // ==========================================
    // 6. ẨN / HIỆN SECTION
    // ==========================================

    async updateVisibility(
        id: string,
        isVisible: boolean,
        userId: string,
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const located = await tx.pageSection.findUnique({
                where: { id },
                select: { pageId: true },
            });

            if (!located) {
                throw new NotFoundException('Không tìm thấy section');
            }

            await lockPage(tx, located.pageId);

            const existing = await tx.pageSection.findUnique({
                where: { id },
            });

            if (!existing) {
                throw new NotFoundException('Không tìm thấy section');
            }

            const updated = await tx.pageSection.update({
                where: { id },
                data: { isVisible },
            });

            await markDraftChanged(tx, existing.pageId);

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'UPDATE_VISIBILITY',
                    entityType: 'PAGE_SECTION',
                    entityId: id,
                    ipAddress,
                    details: {
                        before: { isVisible: existing.isVisible },
                        after: { isVisible: updated.isVisible },
                    },
                },
            });

            return updated;
        });
    }

    // ==========================================
    // 7. XÓA SECTION
    // ==========================================

    async remove(
        id: string,
        userId: string,
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const located = await tx.pageSection.findUnique({
                where: { id },
                select: { pageId: true },
            });

            if (!located) {
                throw new NotFoundException('Không tìm thấy section');
            }

            await lockPage(tx, located.pageId);

            const existing = await tx.pageSection.findUnique({
                where: { id },
                include: {
                    translations: true,
                },
            });

            if (!existing) {
                throw new NotFoundException('Không tìm thấy section');
            }

            await tx.pageSection.delete({
                where: { id },
            });

            await markDraftChanged(tx, existing.pageId);

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'DELETE',
                    entityType: 'PAGE_SECTION',
                    entityId: id,
                    ipAddress,
                    details: {
                        pageId: existing.pageId,
                        type: existing.type,
                        sortOrder: existing.sortOrder,
                    },
                },
            });

            return {
                message: 'Xóa section thành công',
                id,
            };
        });
    }

    // ==========================================
    // 8. KIỂM TRA TEMPLATE
    // ==========================================

    private async getAndValidateTemplate(
        tx: Prisma.TransactionClient,
        templateId: string,
        sectionType: string,
    ) {
        const template = await tx.sectionTemplate.findUnique({
            where: { id: templateId },
        });

        if (!template) {
            throw new NotFoundException(
                'Không tìm thấy section template',
            );
        }

        if (!template.isActive) {
            throw new ConflictException(
                'Section template hiện không hoạt động',
            );
        }

        if (template.name !== sectionType) {
            throw new BadRequestException(
                'Loại section không khớp với template',
            );
        }

        const schema = template.schema as unknown as SectionTemplateSchema;

        if (
            !schema ||
            !Array.isArray(schema.fields)
        ) {
            throw new BadRequestException(
                'Schema của template không hợp lệ',
            );
        }

        return {
            ...template,
            schema,
        };
    }

    // ==========================================
    // 9. KIỂM TRA BẢN DỊCH
    // ==========================================

    private validateTranslations(
        translations: CreatePageSectionDto['translations'],
    ) {
        const locales = translations.map((item) => item.locale);

        if (new Set(locales).size !== locales.length) {
            throw new ConflictException(
                'Không được khai báo trùng ngôn ngữ',
            );
        }
    }
}

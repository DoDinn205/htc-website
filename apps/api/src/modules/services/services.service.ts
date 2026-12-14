import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { QueryContentDto } from '../../common/dto/query-content.dto';
import { paginate, rethrowSlugConflict } from '../../common/utils/prisma-errors';
import { sanitizeRichText } from '../../common/utils/sanitize-richtext';
import { SaveServiceDto } from './dto/save-service.dto';

const DETAIL_INCLUDE = {
    translations: true,
    coverImage: { select: { id: true, secureUrl: true, altText: true } },
    images: {
        orderBy: { sortOrder: 'asc' },
        include: { media: { select: { id: true, secureUrl: true, altText: true } } },
    },
} satisfies Prisma.ServiceInclude;

@Injectable()
export class ServicesService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(query: QueryContentDto) {
        const where: Prisma.ServiceWhereInput = {
            deletedAt: null,
            ...(query.status ? { status: query.status } : {}),
            ...(query.search
                ? { translations: { some: { OR: [
                    { name: { contains: query.search, mode: 'insensitive' } },
                    { slug: { contains: query.search, mode: 'insensitive' } },
                ] } } }
                : {}),
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.service.findMany({
                where, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
                skip: (query.page - 1) * query.limit, take: query.limit,
                include: { translations: true },
            }),
            this.prisma.service.count({ where }),
        ]);

        return { items, pagination: paginate(total, query.page, query.limit) };
    }

    async findOne(id: string) {
        const service = await this.prisma.service.findFirst({
            where: { id, deletedAt: null }, include: DETAIL_INCLUDE,
        });

        if (!service) throw new NotFoundException('Không tìm thấy dịch vụ');

        return service;
    }

    async create(dto: SaveServiceDto, userId: string, ipAddress?: string) {
        this.assertLocales(dto);
        await this.assertMedia(dto);

        try {
            const created = await this.prisma.$transaction(async (tx) => {
                const service = await tx.service.create({
                    data: {
                        status: dto.status ?? 'DRAFT',
                        sortOrder: dto.sortOrder ?? 0,
                        coverImageId: dto.coverImageId ?? null,
                        translations: { create: dto.translations.map((t) => this.data(t)) },
                        images: { create: this.imageData(dto) },
                    },
                });
                await tx.auditLog.create({ data: { userId, action: 'CREATE', entityType: 'SERVICE', entityId: service.id, ipAddress } });
                return service;
            });

            return this.findOne(created.id);
        } catch (error) {
            return rethrowSlugConflict(error);
        }
    }

    async update(id: string, dto: SaveServiceDto, userId: string, ipAddress?: string) {
        await this.findOne(id);
        this.assertLocales(dto);
        await this.assertMedia(dto);

        try {
            await this.prisma.$transaction(async (tx) => {
                await tx.service.update({
                    where: { id },
                    data: {
                        ...(dto.status ? { status: dto.status } : {}),
                        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
                        ...(dto.coverImageId !== undefined ? { coverImageId: dto.coverImageId } : {}),
                    },
                });

                if (dto.images !== undefined) {
                    await tx.serviceImage.deleteMany({ where: { serviceId: id } });
                    await tx.serviceImage.createMany({ data: this.imageData(dto).map((i) => ({ ...i, serviceId: id })) });
                }

                for (const t of dto.translations) {
                    const data = this.data(t);
                    await tx.serviceTranslation.upsert({
                        where: { serviceId_locale: { serviceId: id, locale: t.locale } },
                        create: { serviceId: id, ...data },
                        update: data,
                    });
                }

                await tx.auditLog.create({ data: { userId, action: 'UPDATE', entityType: 'SERVICE', entityId: id, ipAddress } });
            });
        } catch (error) {
            return rethrowSlugConflict(error);
        }

        return this.findOne(id);
    }

    async remove(id: string, userId: string, ipAddress?: string) {
        await this.findOne(id);

        await this.prisma.$transaction(async (tx) => {
            await tx.service.delete({ where: { id } });
            await tx.auditLog.create({ data: { userId, action: 'DELETE', entityType: 'SERVICE', entityId: id, ipAddress } });
        });

        return { message: 'Đã xóa dịch vụ' };
    }

    private data(t: SaveServiceDto['translations'][number]) {
        return {
            locale: t.locale,
            slug: t.slug,
            name: t.name.trim(),
            summary: t.summary?.trim() || null,
            description: t.description?.trim() ? sanitizeRichText(t.description.trim()) : null,
        };
    }

    private imageData(dto: SaveServiceDto) {
        return (dto.images ?? []).map((image, index) => ({
            mediaId: image.mediaId,
            caption: image.caption?.trim() || null,
            sortOrder: (index + 1) * 10,
        }));
    }

    private async assertMedia(dto: SaveServiceDto) {
        const ids = [...new Set([...(dto.images ?? []).map((i) => i.mediaId), ...(dto.coverImageId ? [dto.coverImageId] : [])])];
        if (!ids.length) return;

        const found = await this.prisma.media.count({ where: { id: { in: ids }, deletedAt: null } });

        if (found !== ids.length) throw new BadRequestException('Có ảnh không tồn tại trong thư viện media');
    }

    private assertLocales(dto: SaveServiceDto) {
        const locales = dto.translations.map((t) => t.locale);

        if (new Set(locales).size !== locales.length) throw new BadRequestException('Mỗi ngôn ngữ chỉ được có một bản dịch');
        if (!locales.includes('vi')) throw new BadRequestException('Dịch vụ phải có bản dịch tiếng Việt');
    }
}

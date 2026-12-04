import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { QueryContentDto } from '../../common/dto/query-content.dto';
import { paginate, rethrowSlugConflict } from '../../common/utils/prisma-errors';
import { sanitizeRichText } from '../../common/utils/sanitize-richtext';
import { SaveJobDto } from './dto/save-job.dto';

@Injectable()
export class JobsService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(query: QueryContentDto) {
        const where: Prisma.JobPostWhereInput = {
            deletedAt: null,
            ...(query.status ? { status: query.status } : {}),
            ...(query.search
                ? { translations: { some: { OR: [
                    { title: { contains: query.search, mode: 'insensitive' } },
                    { slug: { contains: query.search, mode: 'insensitive' } },
                ] } } }
                : {}),
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.jobPost.findMany({
                where, orderBy: { createdAt: 'desc' },
                skip: (query.page - 1) * query.limit, take: query.limit,
                include: { translations: { select: { locale: true, slug: true, title: true, location: true } } },
            }),
            this.prisma.jobPost.count({ where }),
        ]);

        return { items, pagination: paginate(total, query.page, query.limit) };
    }

    async findOne(id: string) {
        const job = await this.prisma.jobPost.findFirst({
            where: { id, deletedAt: null }, include: { translations: true },
        });

        if (!job) throw new NotFoundException('Không tìm thấy tin tuyển dụng');

        return job;
    }

    async create(dto: SaveJobDto, userId: string, ipAddress?: string) {
        this.assertLocales(dto);

        try {
            const created = await this.prisma.$transaction(async (tx) => {
                const job = await tx.jobPost.create({
                    data: {
                        status: dto.status ?? 'DRAFT',
                        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
                        translations: { create: dto.translations.map((t) => this.data(t)) },
                    },
                });
                await tx.auditLog.create({ data: { userId, action: 'CREATE', entityType: 'JOB_POST', entityId: job.id, ipAddress } });
                return job;
            });

            return this.findOne(created.id);
        } catch (error) {
            return rethrowSlugConflict(error);
        }
    }

    async update(id: string, dto: SaveJobDto, userId: string, ipAddress?: string) {
        await this.findOne(id);
        this.assertLocales(dto);

        try {
            await this.prisma.$transaction(async (tx) => {
                await tx.jobPost.update({
                    where: { id },
                    data: {
                        ...(dto.status ? { status: dto.status } : {}),
                        ...(dto.expiresAt !== undefined ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null } : {}),
                    },
                });

                for (const t of dto.translations) {
                    const data = this.data(t);
                    await tx.jobPostTranslation.upsert({
                        where: { jobPostId_locale: { jobPostId: id, locale: t.locale } },
                        create: { jobPostId: id, ...data },
                        update: data,
                    });
                }

                await tx.auditLog.create({ data: { userId, action: 'UPDATE', entityType: 'JOB_POST', entityId: id, ipAddress } });
            });
        } catch (error) {
            return rethrowSlugConflict(error);
        }

        return this.findOne(id);
    }

    async remove(id: string, userId: string, ipAddress?: string) {
        await this.findOne(id);

        await this.prisma.$transaction(async (tx) => {
            await tx.jobPost.delete({ where: { id } });
            await tx.auditLog.create({ data: { userId, action: 'DELETE', entityType: 'JOB_POST', entityId: id, ipAddress } });
        });

        return { message: 'Đã xóa tin tuyển dụng' };
    }

    private data(t: SaveJobDto['translations'][number]) {
        const clean = (value?: string) => value?.trim() || null;

        return {
            locale: t.locale,
            slug: t.slug,
            title: t.title.trim(),
            department: clean(t.department),
            location: clean(t.location),
            employmentType: clean(t.employmentType),
            description: sanitizeRichText(t.description),
        };
    }

    private assertLocales(dto: SaveJobDto) {
        const locales = dto.translations.map((t) => t.locale);

        if (new Set(locales).size !== locales.length) throw new BadRequestException('Mỗi ngôn ngữ chỉ được có một bản dịch');
        if (!locales.includes('vi')) throw new BadRequestException('Tin tuyển dụng phải có bản dịch tiếng Việt');
    }
}

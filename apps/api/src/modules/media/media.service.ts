import {
    BadRequestException,
    ConflictException,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
    ALLOWED_FORMATS,
    MAX_UPLOAD_BYTES,
    readCloudinaryConfig,
    requireCloudinaryConfig,
    signParams,
} from './cloudinary.config';
import { QueryMediaDto } from './dto/query-media.dto';
import { RegisterMediaDto } from './dto/register-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';

@Injectable()
export class MediaService {
    private readonly logger = new Logger(MediaService.name);

    constructor(private readonly prisma: PrismaService) { }

    // Giao diện hỏi trước để biết có cho phép upload hay không (không lộ API secret)
    getConfig() {
        const config = readCloudinaryConfig();

        return {
            enabled: config !== null,
            cloudName: config?.cloudName ?? null,
            maxBytes: MAX_UPLOAD_BYTES,
            allowedFormats: ALLOWED_FORMATS.split(','),
        };
    }

    // Trình duyệt upload thẳng lên Cloudinary (không đi qua VPS, tiết kiệm băng thông).
    // Server chỉ ký các tham số cố định: thư mục, định dạng cho phép và thời điểm.
    createUploadSignature() {
        const config = requireCloudinaryConfig();
        const timestamp = Math.floor(Date.now() / 1000);
        const params = {
            allowed_formats: ALLOWED_FORMATS,
            folder: config.folder,
            timestamp,
        };

        return {
            cloudName: config.cloudName,
            apiKey: config.apiKey,
            uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
            ...params,
            signature: signParams(params, config.apiSecret),
        };
    }

    async findAll(query: QueryMediaDto) {
        const where: Prisma.MediaWhereInput = {
            deletedAt: null,
            ...(query.search
                ? {
                    OR: [
                        { fileName: { contains: query.search, mode: 'insensitive' } },
                        { altText: { contains: query.search, mode: 'insensitive' } },
                    ],
                }
                : {}),
        };

        const [items, total] = await this.prisma.$transaction([
            this.prisma.media.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip: (query.page - 1) * query.limit,
                take: query.limit,
            }),
            this.prisma.media.count({ where }),
        ]);

        return {
            items,
            pagination: {
                page: query.page,
                limit: query.limit,
                total,
                totalPages: Math.ceil(total / query.limit),
            },
        };
    }

    // Ghi nhận ảnh đã upload thành công. Chỉ nhận ảnh thuộc đúng tài khoản/thư mục Cloudinary của hệ thống.
    async register(dto: RegisterMediaDto, userId: string, ipAddress?: string) {
        const config = requireCloudinaryConfig();
        const prefix = `https://res.cloudinary.com/${config.cloudName}/`;

        if (!dto.secureUrl.startsWith(prefix)) {
            throw new BadRequestException('Đường dẫn ảnh không thuộc kho Cloudinary của hệ thống');
        }

        if (!dto.publicId.startsWith(`${config.folder}/`)) {
            throw new BadRequestException('Ảnh không nằm trong thư mục được phép');
        }

        if (dto.size !== undefined && dto.size > MAX_UPLOAD_BYTES) {
            throw new BadRequestException('Ảnh vượt quá dung lượng cho phép');
        }

        const existing = await this.prisma.media.findUnique({ where: { publicId: dto.publicId } });

        if (existing && !existing.deletedAt) return existing;

        const data = {
            type: 'IMAGE' as const,
            provider: 'cloudinary',
            publicId: dto.publicId,
            url: dto.secureUrl,
            secureUrl: dto.secureUrl,
            fileName: dto.fileName ?? null,
            format: dto.format ?? null,
            mimeType: dto.format ? `image/${dto.format === 'jpg' ? 'jpeg' : dto.format}` : null,
            width: dto.width ?? null,
            height: dto.height ?? null,
            size: dto.size ?? null,
            altText: dto.altText ?? null,
            folder: config.folder,
            deletedAt: null,
        };

        return this.prisma.$transaction(async (tx) => {
            const media = existing
                ? await tx.media.update({ where: { id: existing.id }, data })
                : await tx.media.create({ data });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'CREATE',
                    entityType: 'MEDIA',
                    entityId: media.id,
                    ipAddress,
                    details: { publicId: media.publicId },
                },
            });

            return media;
        });
    }

    async update(id: string, dto: UpdateMediaDto) {
        await this.getOrThrow(id);

        return this.prisma.media.update({
            where: { id },
            data: { altText: dto.altText?.trim() || null },
        });
    }

    // Không cho xóa ảnh đang được trang hoặc dự án sử dụng, tránh làm hỏng website.
    async remove(id: string, userId: string, ipAddress?: string) {
        const media = await this.getOrThrow(id);

        const [{ count }] = await this.prisma.$queryRaw<{ count: bigint }[]>`
            SELECT COUNT(*)::bigint AS count
            FROM page_section_translations
            WHERE position(${media.secureUrl} in content::text) > 0`;

        // Ảnh chèn trực tiếp trong nội dung HTML (dự án, dịch vụ, tin tức, tuyển dụng)
        const [{ count: inlineCount }] = await this.prisma.$queryRaw<{ count: bigint }[]>`
            SELECT (
                (SELECT COUNT(*) FROM project_translations WHERE position(${media.secureUrl} in COALESCE(description, '')) > 0) +
                (SELECT COUNT(*) FROM service_translations WHERE position(${media.secureUrl} in COALESCE(description, '')) > 0) +
                (SELECT COUNT(*) FROM news_translations WHERE position(${media.secureUrl} in content) > 0) +
                (SELECT COUNT(*) FROM job_post_translations WHERE position(${media.secureUrl} in COALESCE(description, '')) > 0)
            )::bigint AS count`;

        const relations = await this.prisma.media.findUnique({
            where: { id },
            select: {
                _count: {
                    select: {
                        projectCovers: true, projectImages: true, newsCovers: true,
                        milestoneImages: true, serviceCovers: true, serviceImages: true, newsImages: true,
                    },
                },
            },
        });

        const used =
            Number(count) +
            Number(inlineCount) +
            (relations?._count.projectCovers ?? 0) +
            (relations?._count.projectImages ?? 0) +
            (relations?._count.newsCovers ?? 0) +
            (relations?._count.milestoneImages ?? 0) +
            (relations?._count.serviceCovers ?? 0) +
            (relations?._count.serviceImages ?? 0) +
            (relations?._count.newsImages ?? 0);

        if (used > 0) {
            throw new ConflictException(
                `Ảnh đang được sử dụng ở ${used} vị trí. Hãy gỡ ảnh khỏi nội dung trước khi xóa`,
            );
        }

        await this.prisma.$transaction(async (tx) => {
            await tx.media.update({ where: { id }, data: { deletedAt: new Date() } });
            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'DELETE',
                    entityType: 'MEDIA',
                    entityId: id,
                    ipAddress,
                    details: { publicId: media.publicId },
                },
            });
        });

        // Xóa file trên Cloudinary là việc phụ: lỗi chỉ ghi log, không làm hỏng thao tác xóa.
        await this.destroyRemote(media.publicId).catch((error) =>
            this.logger.warn(`Không xóa được ${media.publicId} trên Cloudinary: ${String(error)}`),
        );

        return { message: 'Đã xóa ảnh' };
    }

    private async getOrThrow(id: string) {
        const media = await this.prisma.media.findFirst({ where: { id, deletedAt: null } });

        if (!media) throw new NotFoundException('Không tìm thấy ảnh');

        return media;
    }

    private async destroyRemote(publicId: string) {
        const config = requireCloudinaryConfig();
        const timestamp = Math.floor(Date.now() / 1000);
        const body = new URLSearchParams({
            public_id: publicId,
            timestamp: String(timestamp),
            api_key: config.apiKey,
            signature: signParams({ public_id: publicId, timestamp }, config.apiSecret),
        });

        const response = await fetch(
            `https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`,
            { method: 'POST', body },
        );

        if (!response.ok) throw new Error(`Cloudinary trả về ${response.status}`);
    }
}

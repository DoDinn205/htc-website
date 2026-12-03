
import {
    ConflictException,
    Injectable,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';

import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

import { CreateSectionTemplateDto } from './dto/create-section-template.dto';
import { UpdateSectionTemplateDto } from './dto/update-section-template.dto';

@Injectable()
export class SectionTemplatesService {
    constructor(private readonly prisma: PrismaService) { }

    // 1. Lấy danh sách template
    async findAll() {
        return this.prisma.sectionTemplate.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: {
                        sections: true,
                    },
                },
            },
        });
    }

    // 2. Xem chi tiết template
    async findOne(id: string) {
        const template = await this.prisma.sectionTemplate.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        sections: true,
                    },
                },
            },
        });

        if (!template) {
            throw new NotFoundException('Không tìm thấy section template');
        }

        return template;
    }

    // 3. Tạo template
    async create(
        dto: CreateSectionTemplateDto,
        userId: string,
        ipAddress?: string,
    ) {
        this.validateSchema(dto.schema);

        try {
            return await this.prisma.$transaction(async (tx) => {
                const template = await tx.sectionTemplate.create({
                    data: {
                        name: dto.name,
                        description: dto.description,
                        schema: dto.schema as unknown as Prisma.InputJsonValue,
                        previewUrl: dto.previewUrl,
                    },
                });

                await tx.auditLog.create({
                    data: {
                        userId,
                        action: 'CREATE',
                        entityType: 'SECTION_TEMPLATE',
                        entityId: template.id,
                        ipAddress,
                        details: {
                            name: template.name,
                            description: template.description,
                        },
                    },
                });

                return template;
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException('Tên template đã tồn tại');
            }

            throw error;
        }
    }

    // 4. Cập nhật template
    async update(
        id: string,
        dto: UpdateSectionTemplateDto,
        userId: string,
        ipAddress?: string,
    ) {
        if (dto.schema) {
            this.validateSchema(dto.schema);
        }

        try {
            return await this.prisma.$transaction(async (tx) => {
                const existing = await tx.sectionTemplate.findUnique({
                    where: { id },
                    include: {
                        _count: {
                            select: { sections: true },
                        },
                    },
                });

                if (!existing) {
                    throw new NotFoundException('Không tìm thấy section template');
                }

                // Không thay đổi schema khi template đang được sử dụng
                if (dto.schema && existing._count.sections > 0) {
                    throw new ConflictException(
                        'Không thể thay đổi schema vì template đang được sử dụng. Hãy tạo template mới nếu cần thay đổi cấu trúc trường.',
                    );
                }

                const updated = await tx.sectionTemplate.update({
                    where: { id },
                    data: {
                        ...(dto.name !== undefined ? { name: dto.name } : {}),
                        ...(dto.description !== undefined
                            ? { description: dto.description }
                            : {}),
                        ...(dto.schema !== undefined
                            ? {
                                schema: dto.schema as unknown as Prisma.InputJsonValue,
                            }
                            : {}),
                        ...(dto.previewUrl !== undefined
                            ? { previewUrl: dto.previewUrl }
                            : {}),
                    },
                });

                await tx.auditLog.create({
                    data: {
                        userId,
                        action: 'UPDATE',
                        entityType: 'SECTION_TEMPLATE',
                        entityId: id,
                        ipAddress,
                        details: {
                            before: {
                                name: existing.name,
                                description: existing.description,
                            },
                            after: {
                                name: updated.name,
                                description: updated.description,
                            },
                        },
                    },
                });

                return updated;
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException('Tên template đã tồn tại');
            }

            throw error;
        }
    }

    // 5. Bật hoặc tắt template
    async updateStatus(
        id: string,
        isActive: boolean,
        userId: string,
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const existing = await tx.sectionTemplate.findUnique({
                where: { id },
            });

            if (!existing) {
                throw new NotFoundException('Không tìm thấy section template');
            }

            const updated = await tx.sectionTemplate.update({
                where: { id },
                data: { isActive },
            });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'UPDATE_STATUS',
                    entityType: 'SECTION_TEMPLATE',
                    entityId: id,
                    ipAddress,
                    details: {
                        before: { isActive: existing.isActive },
                        after: { isActive: updated.isActive },
                    },
                },
            });

            return updated;
        });
    }

    // 6. Xóa template
    async remove(
        id: string,
        userId: string,
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const existing = await tx.sectionTemplate.findUnique({
                where: { id },
                include: {
                    _count: {
                        select: { sections: true },
                    },
                },
            });

            if (!existing) {
                throw new NotFoundException('Không tìm thấy section template');
            }

            if (existing._count.sections > 0) {
                throw new ConflictException(
                    'Không thể xóa template đang được sử dụng bởi các section',
                );
            }

            await tx.sectionTemplate.delete({
                where: { id },
            });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'DELETE',
                    entityType: 'SECTION_TEMPLATE',
                    entityId: id,
                    ipAddress,
                    details: {
                        name: existing.name,
                    },
                },
            });

            return {
                message: 'Xóa section template thành công',
                id,
            };
        });
    }

    // Kiểm tra cấu trúc schema
    private validateSchema(
        schema: CreateSectionTemplateDto['schema'],
    ) {
        this.validateFields(schema.fields, 0, '');
    }

    private validateFields(
        fields: CreateSectionTemplateDto['schema']['fields'],
        depth: number,
        parentKey: string,
    ) {
        const keys = fields.map((field) => field.key);

        if (new Set(keys).size !== keys.length) {
            throw new BadRequestException(
                parentKey
                    ? `Các trường trong "${parentKey}" không được trùng key`
                    : 'Các trường trong schema không được trùng key',
            );
        }

        for (const field of fields) {
            const path = parentKey ? `${parentKey}.${field.key}` : field.key;

            if (field.type === 'select' && (!field.options || field.options.length === 0)) {
                throw new BadRequestException(
                    `Trường "${path}" có type select phải khai báo options`,
                );
            }

            if (field.type === 'list') {
                if (depth >= 1) {
                    throw new BadRequestException(
                        `Trường "${path}": danh sách lồng nhau không được hỗ trợ`,
                    );
                }

                if (!field.itemFields || field.itemFields.length === 0) {
                    throw new BadRequestException(
                        `Trường "${path}" có type list phải khai báo itemFields`,
                    );
                }

                this.validateFields(field.itemFields, depth + 1, path);
            } else if (field.itemFields || field.maxItems !== undefined) {
                throw new BadRequestException(
                    `Trường "${path}": itemFields và maxItems chỉ dùng cho type list`,
                );
            }
        }
    }
}

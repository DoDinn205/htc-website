import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { paginate } from '../../common/utils/prisma-errors';
import { QueryInquiryDto, UpdateInquiryDto } from './dto/inquiry.dto';

@Injectable()
export class InquiriesService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(query: QueryInquiryDto) {
        const where: Prisma.ContactInquiryWhereInput = {
            ...(query.status ? { status: query.status } : {}),
            ...(query.search
                ? { OR: [
                    { fullName: { contains: query.search, mode: 'insensitive' } },
                    { email: { contains: query.search, mode: 'insensitive' } },
                    { subject: { contains: query.search, mode: 'insensitive' } },
                    { message: { contains: query.search, mode: 'insensitive' } },
                ] }
                : {}),
        };

        const [items, total, newCount] = await this.prisma.$transaction([
            this.prisma.contactInquiry.findMany({
                where, orderBy: { createdAt: 'desc' },
                skip: (query.page - 1) * query.limit, take: query.limit,
            }),
            this.prisma.contactInquiry.count({ where }),
            this.prisma.contactInquiry.count({ where: { status: 'NEW' } }),
        ]);

        return { items, newCount, pagination: paginate(total, query.page, query.limit) };
    }

    async update(id: string, dto: UpdateInquiryDto) {
        const found = await this.prisma.contactInquiry.findUnique({ where: { id }, select: { id: true } });

        if (!found) throw new NotFoundException('Không tìm thấy liên hệ');

        return this.prisma.contactInquiry.update({
            where: { id },
            data: {
                ...(dto.status ? { status: dto.status } : {}),
                ...(dto.adminNote !== undefined ? { adminNote: dto.adminNote.trim() || null } : {}),
            },
        });
    }

    async remove(id: string, userId: string, ipAddress?: string) {
        const found = await this.prisma.contactInquiry.findUnique({ where: { id }, select: { id: true } });

        if (!found) throw new NotFoundException('Không tìm thấy liên hệ');

        await this.prisma.$transaction(async (tx) => {
            await tx.contactInquiry.delete({ where: { id } });
            await tx.auditLog.create({ data: { userId, action: 'DELETE', entityType: 'CONTACT_INQUIRY', entityId: id, ipAddress } });
        });

        return { message: 'Đã xóa liên hệ' };
    }
}

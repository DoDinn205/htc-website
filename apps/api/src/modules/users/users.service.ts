
import {
    Injectable,
    NotFoundException,
    ConflictException,
    ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '../../../generated/prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthenticatedRequest } from '../auth/guards/auth.guard';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(page = 1, limit = 10) {
        const skip = (page - 1) * limit;

        const [items, total] = await Promise.all([
            this.prisma.user.findMany({
                where: { deletedAt: null },
                select: {
                    id: true,
                    fullName: true,
                    email: true,
                    status: true,
                    lastLoginAt: true,
                    createdAt: true,
                    role: {
                        select: { id: true, name: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            this.prisma.user.count({
                where: { deletedAt: null },
            }),
        ]);

        return {
            items,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async findOne(id: string) {
        const user = await this.prisma.user.findFirst({
            where: { id, deletedAt: null },
            select: {
                id: true,
                fullName: true,
                email: true,
                status: true,
                lastLoginAt: true,
                createdAt: true,
                updatedAt: true,
                role: true,
            },
        });

        if (!user) {
            throw new NotFoundException('Không tìm thấy tài khoản');
        }

        return user;
    }


    async create(
        dto: CreateUserDto,
        currentUser: AuthenticatedRequest['user'],
        ipAddress?: string,
    ) {
        const email = dto.email.trim().toLowerCase();
        const fullName = dto.fullName.trim();
        const passwordHash = await bcrypt.hash(dto.password, 12);

        return this.prisma.$transaction(async (tx) => {
            // Serialize các thao tác thay đổi tài khoản và vai trò
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(731942001)`;
            const existing = await tx.user.findUnique({
                where: { email },
            });

            if (existing) {
                throw new ConflictException('Email đã được sử dụng');
            }

            const role = await tx.role.findUnique({
                where: { id: dto.roleId },
            });

            if (!role) {
                throw new NotFoundException('Vai trò không tồn tại');
            }

            const user = await tx.user.create({
                data: {
                    fullName,
                    email,
                    passwordHash,
                    roleId: dto.roleId,
                },
                select: {
                    id: true,
                    fullName: true,
                    email: true,
                    status: true,
                    role: {
                        select: { id: true, name: true },
                    },
                    createdAt: true,
                },
            });

            await tx.auditLog.create({
                data: {
                    userId: currentUser.id,
                    action: 'CREATE',
                    entityType: 'USER',
                    entityId: user.id,
                    ipAddress: ipAddress ?? null,
                    details: {
                        description: 'Tạo tài khoản người dùng',
                        after: {
                            fullName: user.fullName,
                            email: user.email,
                            status: user.status,
                            role: user.role.name,
                        },
                    },
                },
            });

            return user;
        });
    }



    async update(
        id: string,
        dto: UpdateUserDto,
        currentUser: AuthenticatedRequest['user'],
        ipAddress?: string,
    ) {
        return this.prisma.$transaction(async (tx) => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(731942001)`;
            const target = await tx.user.findFirst({
                where: { id, deletedAt: null },
                include: {
                    role: true,
                },
            });

            if (!target) {
                throw new NotFoundException('Không tìm thấy tài khoản');
            }

            const data: Prisma.UserUpdateInput = {};

            if (dto.fullName !== undefined) {
                data.fullName = dto.fullName.trim();
            }

            if (dto.email !== undefined) {
                const email = dto.email.trim().toLowerCase();

                const existing = await tx.user.findUnique({
                    where: { email },
                });

                if (existing && existing.id !== id) {
                    throw new ConflictException('Email đã được sử dụng');
                }

                data.email = email;
            }

            let newRoleName = target.role.name;

            if (dto.roleId !== undefined) {
                const role = await tx.role.findUnique({
                    where: { id: dto.roleId },
                });

                if (!role) {
                    throw new NotFoundException('Vai trò không tồn tại');
                }

                data.role = {
                    connect: { id: dto.roleId },
                };

                newRoleName = role.name;
            }

            if (dto.status !== undefined) {
                if (dto.status === 'INACTIVE') {
                    throw new ConflictException(
                        'Vui lòng sử dụng chức năng khóa tài khoản',
                    );
                }

                data.status = dto.status;
            }

            const isLastSuperAdmin =
                target.role.name === 'SUPER_ADMIN' &&
                target.status === 'ACTIVE' &&
                target.deletedAt === null;

            const isRemovingSuperAdmin =
                newRoleName !== 'SUPER_ADMIN' ||
                data.status === 'INACTIVE';

            if (isLastSuperAdmin && isRemovingSuperAdmin) {
                const superAdminRole = await tx.role.findUnique({
                    where: { name: 'SUPER_ADMIN' },
                });

                if (superAdminRole) {
                    const totalSuperAdmins = await tx.user.count({
                        where: {
                            roleId: superAdminRole.id,
                            status: 'ACTIVE',
                            deletedAt: null,
                        },
                    });

                    if (totalSuperAdmins <= 1) {
                        throw new ForbiddenException(
                            'Không thể hạ quyền SUPER_ADMIN cuối cùng',
                        );
                    }
                }
            }

            const updatedUser = await tx.user.update({
                where: { id },
                data,
                select: {
                    id: true,
                    fullName: true,
                    email: true,
                    status: true,
                    role: {
                        select: { id: true, name: true },
                    },
                    updatedAt: true,
                },
            });

            await tx.auditLog.create({
                data: {
                    userId: currentUser.id,
                    action: 'UPDATE',
                    entityType: 'USER',
                    entityId: id,
                    ipAddress: ipAddress ?? null,
                    details: {
                        description: 'Cập nhật tài khoản người dùng',
                        before: {
                            fullName: target.fullName,
                            email: target.email,
                            status: target.status,
                            role: target.role.name,
                        },
                        after: {
                            fullName: updatedUser.fullName,
                            email: updatedUser.email,
                            status: updatedUser.status,
                            role: updatedUser.role.name,
                        },
                    },
                },
            });

            return updatedUser;
        });
    }



    async deactivate(
        id: string,
        currentUser: AuthenticatedRequest['user'],
        ipAddress?: string,
    ) {
        // Không cho phép tự khóa tài khoản đang đăng nhập
        if (id === currentUser.id) {
            throw new ForbiddenException(
                'Bạn không thể tự khóa tài khoản đang đăng nhập',
            );
        }

        return this.prisma.$transaction(async (tx) => {
            await tx.$executeRaw`SELECT pg_advisory_xact_lock(731942001)`;
            const target = await tx.user.findFirst({
                where: {
                    id,
                    deletedAt: null,
                },
                include: {
                    role: true,
                },
            });

            if (!target) {
                throw new NotFoundException('Không tìm thấy tài khoản');
            }

            // Bảo vệ SUPER_ADMIN cuối cùng
            if (
                target.role.name === 'SUPER_ADMIN' &&
                target.status === 'ACTIVE'
            ) {
                const totalSuperAdmins = await tx.user.count({
                    where: {
                        roleId: target.roleId,
                        status: 'ACTIVE',
                        deletedAt: null,
                    },
                });

                if (totalSuperAdmins <= 1) {
                    throw new ForbiddenException(
                        'Không thể khóa SUPER_ADMIN cuối cùng',
                    );
                }
            }

            const now = new Date();

            // Vô hiệu hóa tài khoản
            await tx.user.update({
                where: { id },
                data: {
                    status: 'INACTIVE',
                    deletedAt: now,
                },
            });

            // Thu hồi tất cả session còn hiệu lực
            const revokedSessions = await tx.adminSession.updateMany({
                where: {
                    userId: id,
                    revokedAt: null,
                },
                data: {
                    revokedAt: now,
                },
            });

            // Ghi nhật ký thao tác
            await tx.auditLog.create({
                data: {
                    userId: currentUser.id,
                    action: 'DEACTIVATE',
                    entityType: 'USER',
                    entityId: id,
                    ipAddress: ipAddress ?? null,
                    details: {
                        description: 'Vô hiệu hóa tài khoản người dùng',
                        before: {
                            fullName: target.fullName,
                            email: target.email,
                            status: target.status,
                            role: target.role.name,
                        },
                        after: {
                            status: 'INACTIVE',
                            deletedAt: now.toISOString(),
                        },
                        revokedSessionCount: revokedSessions.count,
                    },
                },
            });

            return {
                message: 'Đã vô hiệu hóa tài khoản',
                revokedSessionCount: revokedSessions.count,
            };
        });
    }

}

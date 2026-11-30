
import {
    Injectable,
    UnauthorizedException,
    NotFoundException,
} from '@nestjs/common';
import { randomBytes, createHash } from 'crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

export const SESSION_COOKIE_NAME = 'htc_admin_session';
export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export function hashSessionToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
    constructor(private readonly prisma: PrismaService) { }

    async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
        const email = dto.email.trim().toLowerCase();

        const user = await this.prisma.user.findUnique({
            where: { email },
            include: { role: true },
        });

        if (!user || user.status !== 'ACTIVE') {
            throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
        }

        const passwordValid = await bcrypt.compare(
            dto.password,
            user.passwordHash,
        );

        if (!passwordValid) {
            throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
        }

        const token = randomBytes(32).toString('hex');
        const tokenHash = hashSessionToken(token);
        const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

        const session = await this.prisma.adminSession.create({
            data: {
                userId: user.id,
                tokenHash,
                expiresAt,
                ipAddress,
                userAgent,
            },
        });

        await this.prisma.user.update({
            where: { id: user.id },
            data: { lastLoginAt: new Date() },
        });

        return {
            token,
            expiresAt,
            user: {
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                role: user.role.name,
            },
            sessionId: session.id,
        };
    }

    async findValidSession(token: string) {
        const tokenHash = hashSessionToken(token);

        return this.prisma.adminSession.findFirst({
            where: {
                tokenHash,
                revokedAt: null,
                expiresAt: { gt: new Date() },
                user: { status: 'ACTIVE' },
            },
            include: {
                user: { include: { role: true } },
            },
        });
    }

    async logout(token: string) {
        const tokenHash = hashSessionToken(token);

        await this.prisma.adminSession.updateMany({
            where: {
                tokenHash,
                revokedAt: null,
            },
            data: { revokedAt: new Date() },
        });
    }

    async getSessions(userId: string) {
        return this.prisma.adminSession.findMany({
            where: {
                userId,
                revokedAt: null,
                expiresAt: { gt: new Date() },
            },
            select: {
                id: true,
                ipAddress: true,
                userAgent: true,
                createdAt: true,
                expiresAt: true,
            },
            orderBy: { createdAt: 'desc' },
        });
    }

    async revokeSession(userId: string, sessionId: string) {
        const result = await this.prisma.adminSession.updateMany({
            where: {
                id: sessionId,
                userId,
                revokedAt: null,
            },
            data: { revokedAt: new Date() },
        });

        if (result.count === 0) {
            throw new NotFoundException('Không tìm thấy phiên đăng nhập');
        }
    }
}


import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Post,
    Req,
    Res,
    UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService, SESSION_COOKIE_NAME, SESSION_DURATION_MS } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { AuthGuard } from './guards/auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuthenticatedUser } from './guards/auth.guard';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    private cookieOptions() {
        return {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax' as const,
            path: '/',
            maxAge: SESSION_DURATION_MS,
        };
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(
        @Body() dto: LoginDto,
        @Req() request: Request,
        @Res({ passthrough: true }) response: Response,
    ) {
        const result = await this.authService.login(
            dto,
            request.ip,
            request.headers['user-agent'],
        );

        response.cookie(
            SESSION_COOKIE_NAME,
            result.token,
            this.cookieOptions(),
        );

        return {
            message: 'Đăng nhập thành công',
            user: result.user,
            expiresAt: result.expiresAt,
        };
    }

    @Post('logout')
    @UseGuards(AuthGuard)
    @HttpCode(HttpStatus.OK)
    async logout(
        @Req() request: Request,
        @Res({ passthrough: true }) response: Response,
    ) {
        const token = request.cookies?.[SESSION_COOKIE_NAME];

        if (token) {
            await this.authService.logout(token);
        }

        response.clearCookie(SESSION_COOKIE_NAME, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
        });

        return { message: 'Đăng xuất thành công' };
    }

    @Get('me')
    @UseGuards(AuthGuard)
    me(@CurrentUser() user: AuthenticatedUser) {
        return { user };
    }

    @Get('sessions')
    @UseGuards(AuthGuard)
    sessions(@CurrentUser() user: AuthenticatedUser) {
        return this.authService.getSessions(user.id);
    }

    @Delete('sessions/:id')
    @UseGuards(AuthGuard)
    async revokeSession(
        @CurrentUser() user: AuthenticatedUser,
        @Param('id') sessionId: string,
    ) {
        await this.authService.revokeSession(user.id, sessionId);

        return { message: 'Đã thu hồi phiên đăng nhập' };
    }
}

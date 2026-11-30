
import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import {
    AuthService,
    SESSION_COOKIE_NAME,
} from '../auth.service';

export interface AuthenticatedUser {
    id: string;
    email: string;
    fullName: string;
    role: string;
}

export interface AuthenticatedRequest extends Request {
    user: AuthenticatedUser;
    sessionId: string;
}

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(private readonly authService: AuthService) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<Request>();

        const token = request.cookies?.[SESSION_COOKIE_NAME];

        if (!token || typeof token !== 'string') {
            throw new UnauthorizedException('Vui lòng đăng nhập');
        }

        const session = await this.authService.findValidSession(token);

        if (!session) {
            throw new UnauthorizedException('Phiên đăng nhập không hợp lệ');
        }

        const authenticatedRequest = request as AuthenticatedRequest;

        authenticatedRequest.user = {
            id: session.user.id,
            email: session.user.email,
            fullName: session.user.fullName,
            role: session.user.role.name,
        };

        authenticatedRequest.sessionId = session.id;

        return true;
    }
}

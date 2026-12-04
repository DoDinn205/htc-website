import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { SaveSettingsDto } from './dto/save-settings.dto';
import { SettingsService } from './settings.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
}

@Controller('settings')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class SettingsController {
    constructor(private readonly service: SettingsService) { }

    // GET /api/v1/settings
    @Get()
    getAll() {
        return this.service.getAll();
    }

    // PUT /api/v1/settings (mỗi nhóm gửi lên được thay thế toàn bộ)
    @Put()
    save(@Body() dto: SaveSettingsDto, @CurrentUser() user: AuthenticatedUser, @Req() request: Request) {
        return this.service.save(dto, user.id, request.ip);
    }
}

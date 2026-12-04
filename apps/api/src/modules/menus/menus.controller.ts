import { Body, Controller, Get, Param, Put, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { SaveMenuDto } from './dto/save-menu.dto';
import { MenusService, parseLocation } from './menus.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
}

@Controller('menus')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class MenusController {
    constructor(private readonly service: MenusService) { }

    // GET /api/v1/menus/header | footer
    @Get(':location')
    get(@Param('location') location: string) {
        return this.service.get(parseLocation(location));
    }

    // PUT /api/v1/menus/header | footer (thay thế toàn bộ mục của menu)
    @Put(':location')
    save(
        @Param('location') location: string,
        @Body() dto: SaveMenuDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.service.save(parseLocation(location), dto, user.id, request.ip);
    }
}

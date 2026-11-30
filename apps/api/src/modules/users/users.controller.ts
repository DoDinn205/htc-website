
import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Param,
    Query,
    Body,
    ParseUUIDPipe,
    ParseIntPipe,
    DefaultValuePipe,
    UseGuards,
    Req,
} from '@nestjs/common';

import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
    AuthGuard,
    AuthenticatedRequest,
} from '../auth/guards/auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Request } from 'express';

@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get()
    findAll(
        @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
        @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    ) {
        return this.usersService.findAll(
            Math.max(1, page),
            Math.min(100, Math.max(1, limit)),
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.usersService.findOne(id);
    }

    @Post()
    create(
        @Body() dto: CreateUserDto,
        @CurrentUser() currentUser: AuthenticatedRequest['user'],
        @Req() request: Request,
    ) {
        return this.usersService.create(
            dto,
            currentUser,
            request.ip,
        );
    }

    @Patch(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateUserDto,
        @CurrentUser() currentUser: AuthenticatedRequest['user'],
        @Req() request: Request,
    ) {
        return this.usersService.update(
            id,
            dto,
            currentUser,
            request.ip,
        );
    }

    @Delete(':id')
    deactivate(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() currentUser: AuthenticatedRequest['user'],
        @Req() request: Request,
    ) {
        return this.usersService.deactivate(
            id,
            currentUser,
            request.ip,
        );
    }
}

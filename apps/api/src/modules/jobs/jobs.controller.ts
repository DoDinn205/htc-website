import {
    Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, Req, UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { JobsService } from './jobs.service';
import { SaveJobDto } from './dto/save-job.dto';
import { QueryContentDto } from '../../common/dto/query-content.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
}

@Controller('jobs')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class JobsController {
    constructor(private readonly service: JobsService) { }

    @Get()
    findAll(@Query() query: QueryContentDto) {
        return this.service.findAll(query);
    }

    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.service.findOne(id);
    }

    @Post()
    create(@Body() dto: SaveJobDto, @CurrentUser() user: AuthenticatedUser, @Req() request: Request) {
        return this.service.create(dto, user.id, request.ip);
    }

    // PUT: thay thế các bản dịch được gửi lên
    @Put(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SaveJobDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.service.update(id, dto, user.id, request.ip);
    }

    @Delete(':id')
    remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser, @Req() request: Request) {
        return this.service.remove(id, user.id, request.ip);
    }
}

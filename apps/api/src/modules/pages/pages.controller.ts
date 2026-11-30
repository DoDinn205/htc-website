
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { PagesService } from './pages.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { QueryPageDto } from './dto/query-page.dto';

import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
    email: string;
    fullName: string;
    role: string;
}

@Controller('pages')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class PagesController {
    constructor(private readonly pagesService: PagesService) { }

    // GET /api/v1/pages
    @Get()
    findAll(@Query() query: QueryPageDto) {
        return this.pagesService.findAll(query);
    }

    // GET /api/v1/pages/:id
    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.pagesService.findOne(id);
    }

    // POST /api/v1/pages
    @Post()
    create(
        @Body() dto: CreatePageDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.pagesService.create(
            dto,
            user.id,
            request.ip,
        );
    }

    // PATCH /api/v1/pages/:id
    @Patch(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdatePageDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.pagesService.update(
            id,
            dto,
            user.id,
            request.ip,
        );
    }

    // DELETE /api/v1/pages/:id
    @Delete(':id')
    archive(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.pagesService.archive(
            id,
            user.id,
            request.ip,
        );
    }
}

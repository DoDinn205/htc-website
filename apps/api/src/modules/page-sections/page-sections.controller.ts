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

import { PageSectionsService } from './page-sections.service';
import { CreatePageSectionDto } from './dto/create-page-section.dto';
import { UpdatePageSectionDto } from './dto/update-page-section.dto';
import { UpdateSectionOrderDto } from './dto/update-section-order.dto';
import { UpdateSectionVisibilityDto } from './dto/update-section-visibility.dto';

import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
}

@Controller('page-sections')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class PageSectionsController {
    constructor(
        private readonly pageSectionsService: PageSectionsService,
    ) { }

    // Lấy danh sách section theo pageId
    @Get()
    findAll(
        @Query('pageId', ParseUUIDPipe) pageId: string,
    ) {
        return this.pageSectionsService.findAll(pageId);
    }

    // Xem chi tiết một section
    @Get(':id')
    findOne(
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.pageSectionsService.findOne(id);
    }

    // Tạo section mới
    @Post()
    create(
        @Body() dto: CreatePageSectionDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() req: Request,
    ) {
        return this.pageSectionsService.create(
            dto,
            user.id,
            req.ip,
        );
    }

    // Cập nhật section
    @Patch(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdatePageSectionDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() req: Request,
    ) {
        return this.pageSectionsService.update(
            id,
            dto,
            user.id,
            req.ip,
        );
    }

    // Thay đổi thứ tự các section trong một trang
    @Patch('page/:pageId/order')
    updateOrder(
        @Param('pageId', ParseUUIDPipe) pageId: string,
        @Body() dto: UpdateSectionOrderDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() req: Request,
    ) {
        return this.pageSectionsService.updateOrder(
            pageId,
            dto,
            user.id,
            req.ip,
        );
    }

    // Ẩn hoặc hiện section
    @Patch(':id/visibility')
    updateVisibility(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateSectionVisibilityDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() req: Request,
    ) {
        return this.pageSectionsService.updateVisibility(
            id,
            dto.isVisible,
            user.id,
            req.ip,
        );
    }

    // Xóa section
    @Delete(':id')
    remove(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthenticatedUser,
        @Req() req: Request,
    ) {
        return this.pageSectionsService.remove(
            id,
            user.id,
            req.ip,
        );
    }
}
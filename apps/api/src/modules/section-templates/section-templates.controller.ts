
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { SectionTemplatesService } from './section-templates.service';
import { CreateSectionTemplateDto } from './dto/create-section-template.dto';
import { UpdateSectionTemplateDto } from './dto/update-section-template.dto';
import { UpdateSectionTemplateStatusDto } from './dto/update-section-template-status.dto';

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

@Controller('section-templates')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class SectionTemplatesController {
    constructor(
        private readonly sectionTemplatesService: SectionTemplatesService,
    ) { }

    // GET /api/v1/section-templates
    @Get()
    findAll() {
        return this.sectionTemplatesService.findAll();
    }

    // GET /api/v1/section-templates/:id
    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.sectionTemplatesService.findOne(id);
    }

    // POST /api/v1/section-templates
    @Post()
    create(
        @Body() dto: CreateSectionTemplateDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.sectionTemplatesService.create(
            dto,
            user.id,
            request.ip,
        );
    }

    // PATCH /api/v1/section-templates/:id
    @Patch(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateSectionTemplateDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.sectionTemplatesService.update(
            id,
            dto,
            user.id,
            request.ip,
        );
    }

    // PATCH /api/v1/section-templates/:id/status
    @Patch(':id/status')
    updateStatus(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateSectionTemplateStatusDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.sectionTemplatesService.updateStatus(
            id,
            dto.isActive,
            user.id,
            request.ip,
        );
    }

    // DELETE /api/v1/section-templates/:id
    @Delete(':id')
    remove(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.sectionTemplatesService.remove(
            id,
            user.id,
            request.ip,
        );
    }
}

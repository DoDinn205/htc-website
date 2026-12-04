import {
    Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Query, Req, UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { InquiriesService } from './inquiries.service';
import { QueryInquiryDto, UpdateInquiryDto } from './dto/inquiry.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
}

@Controller('inquiries')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class InquiriesController {
    constructor(private readonly service: InquiriesService) { }

    @Get()
    findAll(@Query() query: QueryInquiryDto) {
        return this.service.findAll(query);
    }

    @Patch(':id')
    update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateInquiryDto) {
        return this.service.update(id, dto);
    }

    @Delete(':id')
    remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser, @Req() request: Request) {
        return this.service.remove(id, user.id, request.ip);
    }
}

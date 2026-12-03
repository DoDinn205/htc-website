import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { MediaService } from './media.service';
import { QueryMediaDto } from './dto/query-media.dto';
import { RegisterMediaDto } from './dto/register-media.dto';
import { UpdateMediaDto } from './dto/update-media.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
}

@Controller('media')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class MediaController {
    constructor(private readonly mediaService: MediaService) { }

    // GET /api/v1/media/config
    @Get('config')
    getConfig() {
        return this.mediaService.getConfig();
    }

    // POST /api/v1/media/sign
    @Post('sign')
    @HttpCode(HttpStatus.OK)
    sign() {
        return this.mediaService.createUploadSignature();
    }

    // GET /api/v1/media
    @Get()
    findAll(@Query() query: QueryMediaDto) {
        return this.mediaService.findAll(query);
    }

    // POST /api/v1/media
    @Post()
    register(
        @Body() dto: RegisterMediaDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.mediaService.register(dto, user.id, request.ip);
    }

    // PATCH /api/v1/media/:id
    @Patch(':id')
    update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateMediaDto) {
        return this.mediaService.update(id, dto);
    }

    // DELETE /api/v1/media/:id
    @Delete(':id')
    remove(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.mediaService.remove(id, user.id, request.ip);
    }
}

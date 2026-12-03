import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ProjectsService } from './projects.service';
import { QueryProjectDto } from './dto/query-project.dto';
import { SaveProjectDto } from './dto/save-project.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

interface AuthenticatedUser {
    id: string;
}

@Controller('projects')
@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class ProjectsController {
    constructor(private readonly projectsService: ProjectsService) { }

    // GET /api/v1/projects
    @Get()
    findAll(@Query() query: QueryProjectDto) {
        return this.projectsService.findAll(query);
    }

    // GET /api/v1/projects/:id
    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.projectsService.findOne(id);
    }

    // POST /api/v1/projects
    @Post()
    create(
        @Body() dto: SaveProjectDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.projectsService.create(dto, user.id, request.ip);
    }

    // PUT /api/v1/projects/:id (thay thế toàn bộ bản dịch, mốc thời gian và ảnh được gửi lên)
    @Put(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SaveProjectDto,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.projectsService.update(id, dto, user.id, request.ip);
    }

    // DELETE /api/v1/projects/:id
    @Delete(':id')
    remove(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: AuthenticatedUser,
        @Req() request: Request,
    ) {
        return this.projectsService.remove(id, user.id, request.ip);
    }
}

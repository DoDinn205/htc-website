import { Controller, Get, Param, Query } from '@nestjs/common';
import { PublicPageQueryDto } from './dto/public-page-query.dto';
import { PublicProjectListQueryDto } from './dto/public-project-query.dto';
import { PublicProjectsService } from './public-projects.service';

// Không yêu cầu đăng nhập. Chỉ trả về dự án đã xuất bản.
@Controller('public/projects')
export class PublicProjectsController {
    constructor(private readonly service: PublicProjectsService) { }

    // GET /api/v1/public/projects?locale=vi&page=1&category=...&featured=true
    @Get()
    list(@Query() query: PublicProjectListQueryDto) {
        return this.service.list(query);
    }

    // GET /api/v1/public/projects/:slug?locale=en
    @Get(':slug')
    bySlug(@Param('slug') slug: string, @Query() query: PublicPageQueryDto) {
        return this.service.getBySlug(slug, query.locale ?? 'vi');
    }
}

import { Controller, Get, Param, Query } from '@nestjs/common';
import { PublicPageQueryDto } from './dto/public-page-query.dto';
import { PublicPagesService } from './public-pages.service';

// Không yêu cầu đăng nhập. Chỉ trả về nội dung đã xuất bản.
@Controller('public/pages')
export class PublicPagesController {
    constructor(private readonly publicPagesService: PublicPagesService) { }

    // GET /api/v1/public/pages/home?locale=vi
    // Khai báo trước ':slug' để 'home' không bị hiểu là một slug.
    @Get('home')
    home(@Query() query: PublicPageQueryDto) {
        return this.publicPagesService.getHome(query.locale);
    }

    // GET /api/v1/public/pages/:slug?locale=en
    @Get(':slug')
    bySlug(
        @Param('slug') slug: string,
        @Query() query: PublicPageQueryDto,
    ) {
        return this.publicPagesService.getBySlug(slug, query.locale);
    }
}

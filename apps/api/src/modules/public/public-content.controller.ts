import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { ContactDto } from './dto/contact.dto';
import { PublicPageQueryDto } from './dto/public-page-query.dto';
import { PublicListQueryDto } from './dto/public-content-query.dto';
import { PublicContentService } from './public-content.service';
import { PublicSiteService } from './public-site.service';

// Không yêu cầu đăng nhập. Chỉ trả về nội dung đã xuất bản.
@Controller('public')
export class PublicContentController {
    constructor(
        private readonly service: PublicContentService,
        private readonly site: PublicSiteService,
    ) { }

    // GET /api/v1/public/site?locale=vi (cài đặt chung và menu)
    @Get('site')
    getSite(@Query() query: PublicPageQueryDto) {
        return this.site.getSite(query.locale ?? 'vi');
    }

    // GET /api/v1/public/sitemap (dùng cho sitemap.xml của website)
    @Get('sitemap')
    sitemap() {
        return this.site.getSitemap();
    }

    @Get('services')
    services(@Query() query: PublicPageQueryDto) {
        return this.service.listServices(query.locale ?? 'vi');
    }

    @Get('services/:slug')
    serviceBySlug(@Param('slug') slug: string, @Query() query: PublicPageQueryDto) {
        return this.service.getService(slug, query.locale ?? 'vi');
    }

    @Get('news')
    news(@Query() query: PublicListQueryDto) {
        return this.service.listNews(query);
    }

    @Get('news/:slug')
    newsBySlug(@Param('slug') slug: string, @Query() query: PublicPageQueryDto) {
        return this.service.getNews(slug, query.locale ?? 'vi');
    }

    @Get('jobs')
    jobs(@Query() query: PublicPageQueryDto) {
        return this.service.listJobs(query.locale ?? 'vi');
    }

    @Get('jobs/:slug')
    jobBySlug(@Param('slug') slug: string, @Query() query: PublicPageQueryDto) {
        return this.service.getJob(slug, query.locale ?? 'vi');
    }

    // POST /api/v1/public/contact
    @Post('contact')
    @HttpCode(HttpStatus.OK)
    contact(@Body() dto: ContactDto, @Req() request: Request) {
        return this.service.submitContact(dto, request.ip ?? 'unknown');
    }
}

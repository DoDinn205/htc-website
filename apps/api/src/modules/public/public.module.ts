import { Module } from '@nestjs/common';
import { PublicContentController } from './public-content.controller';
import { PublicContentService } from './public-content.service';
import { PublicPagesController } from './public-pages.controller';
import { PublicPagesService } from './public-pages.service';
import { PublicProjectsController } from './public-projects.controller';
import { PublicProjectsService } from './public-projects.service';
import { PublicSiteService } from './public-site.service';
import { SettingsModule } from '../settings/settings.module';

@Module({
    imports: [SettingsModule],
    controllers: [PublicPagesController, PublicProjectsController, PublicContentController],
    providers: [PublicPagesService, PublicProjectsService, PublicContentService, PublicSiteService],
})
export class PublicModule { }

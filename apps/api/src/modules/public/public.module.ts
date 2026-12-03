import { Module } from '@nestjs/common';
import { PublicPagesController } from './public-pages.controller';
import { PublicPagesService } from './public-pages.service';
import { PublicProjectsController } from './public-projects.controller';
import { PublicProjectsService } from './public-projects.service';

@Module({
    controllers: [PublicPagesController, PublicProjectsController],
    providers: [PublicPagesService, PublicProjectsService],
})
export class PublicModule { }

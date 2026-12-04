import { Module } from '@nestjs/common';
import { NewsController } from './news.controller';
import { NewsService } from './news.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [PrismaModule, AuthModule],
    controllers: [NewsController],
    providers: [NewsService, RolesGuard],
})
export class NewsModule { }

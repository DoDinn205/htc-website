
import { Module, Controller, Get } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PagesModule } from './pages/pages.module';
import { SectionTemplatesModule } from './section-templates/section-templates.module';
import { PageSectionsModule } from './page-sections/page-sections.module';
import { PublicModule } from './public/public.module';
import { MediaModule } from './media/media.module';
import { ProjectsModule } from './projects/projects.module';
import { ServicesModule } from './services/services.module';
import { NewsModule } from './news/news.module';
import { JobsModule } from './jobs/jobs.module';
import { InquiriesModule } from './inquiries/inquiries.module';
import { SettingsModule } from './settings/settings.module';
import { MenusModule } from './menus/menus.module';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'htc-api',
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    PagesModule,
    SectionTemplatesModule,
    PageSectionsModule,
    PublicModule,
    MediaModule,
    ProjectsModule,
    ServicesModule,
    NewsModule,
    JobsModule,
    InquiriesModule,
    SettingsModule,
    MenusModule,
  ],
  controllers: [HealthController],
})
export class AppModule { }

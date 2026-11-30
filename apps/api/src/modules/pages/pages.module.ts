
import { Module } from '@nestjs/common';

import { PagesController } from './pages.controller';
import { PagesService } from './pages.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [
        PrismaModule,
        AuthModule,
    ],
    controllers: [PagesController],
    providers: [
        PagesService,
        RolesGuard,
    ],
    exports: [PagesService],
})
export class PagesModule { }

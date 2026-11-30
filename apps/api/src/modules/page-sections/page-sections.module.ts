import { Module } from '@nestjs/common';

import { PageSectionsController } from './page-sections.controller';
import { PageSectionsService } from './page-sections.service';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [
        PrismaModule,
        AuthModule,
    ],
    controllers: [
        PageSectionsController,
    ],
    providers: [
        PageSectionsService,
        RolesGuard,
    ],
    exports: [
        PageSectionsService,
    ],
})
export class PageSectionsModule { }
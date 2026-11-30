
import { Module } from '@nestjs/common';

import { SectionTemplatesController } from './section-templates.controller';
import { SectionTemplatesService } from './section-templates.service';

import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [
        PrismaModule,
        AuthModule,
    ],
    controllers: [SectionTemplatesController],
    providers: [
        SectionTemplatesService,
        RolesGuard,
    ],
    exports: [SectionTemplatesService],
})
export class SectionTemplatesModule { }

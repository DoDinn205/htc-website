import { Module } from '@nestjs/common';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [PrismaModule, AuthModule],
    controllers: [JobsController],
    providers: [JobsService, RolesGuard],
})
export class JobsModule { }

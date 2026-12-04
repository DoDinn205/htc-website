import { Module } from '@nestjs/common';
import { ServicesController } from './services.controller';
import { ServicesService } from './services.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [PrismaModule, AuthModule],
    controllers: [ServicesController],
    providers: [ServicesService, RolesGuard],
})
export class ServicesModule { }

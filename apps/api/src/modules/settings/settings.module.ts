import { Module } from '@nestjs/common';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [PrismaModule, AuthModule],
    controllers: [SettingsController],
    providers: [SettingsService, RolesGuard],
    exports: [SettingsService],
})
export class SettingsModule { }

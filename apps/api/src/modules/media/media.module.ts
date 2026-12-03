import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
    imports: [PrismaModule, AuthModule],
    controllers: [MediaController],
    providers: [MediaService, RolesGuard],
    exports: [MediaService],
})
export class MediaModule { }

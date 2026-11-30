
import { IsBoolean } from 'class-validator';

export class UpdateSectionTemplateStatusDto {
    @IsBoolean()
    isActive!: boolean;
}

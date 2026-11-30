
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsInt,
    IsIn,
    IsNotEmpty,
    IsObject,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePageSectionTranslationDto {
    @IsIn(['vi', 'en'])
    locale!: 'vi' | 'en';

    @IsObject()
    content!: Record<string, unknown>;
}

export class CreatePageSectionDto {
    @IsUUID()
    pageId!: string;

    // Bắt buộc: nội dung luôn được kiểm tra và làm sạch theo schema của template.
    @IsUUID()
    templateId!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    type!: string;

    @IsOptional()
    @IsInt()
    @Min(0)
    sortOrder?: number;

    @IsOptional()
    @IsBoolean()
    isVisible?: boolean;

    @IsOptional()
    @IsObject()
    settings?: Record<string, unknown>;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(2)
    @ValidateNested({ each: true })
    @Type(() => CreatePageSectionTranslationDto)
    translations!: CreatePageSectionTranslationDto[];
}

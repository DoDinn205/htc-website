
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsInt,
    IsIn,
    IsObject,
    IsOptional,
    IsString,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreatePageSectionTranslationDto } from './create-page-section.dto';

export class UpdatePageSectionDto {
    @IsOptional()
    @IsString()
    @MaxLength(100)
    type?: string;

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

    @IsOptional()
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(2)
    @ValidateNested({ each: true })
    @Type(() => CreatePageSectionTranslationDto)
    translations?: CreatePageSectionTranslationDto[];
}

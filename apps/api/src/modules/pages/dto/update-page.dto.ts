
import {
    IsArray,
    IsBoolean,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    ValidateNested,
    ArrayMinSize,
    ArrayMaxSize,
} from 'class-validator';

import { Type } from 'class-transformer';
import { CreatePageTranslationDto } from './create-page.dto';

export class UpdatePageDto {
    @IsOptional()
    @IsString()
    @MaxLength(255)
    @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
        message:
            'Slug chỉ được chứa chữ thường, số và dấu gạch ngang',
    })
    slug?: string;

    @IsOptional()
    @IsBoolean()
    isHomePage?: boolean;

    @IsOptional()
    @IsArray()
    @ArrayMinSize(1, {
        message: 'Phải có ít nhất một bản dịch',
    })
    @ArrayMaxSize(2, {
        message: 'Chỉ hỗ trợ tối đa hai bản dịch VI và EN',
    })
    @ValidateNested({ each: true })
    @Type(() => CreatePageTranslationDto)
    translations?: CreatePageTranslationDto[];
}


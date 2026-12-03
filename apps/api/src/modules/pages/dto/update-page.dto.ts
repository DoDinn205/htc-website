
import {
    IsArray,
    IsBoolean,
    IsOptional,
    ValidateNested,
    ArrayMinSize,
    ArrayMaxSize,
} from 'class-validator';

import { Type } from 'class-transformer';
import { CreatePageTranslationDto } from './create-page.dto';

export class UpdatePageDto {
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


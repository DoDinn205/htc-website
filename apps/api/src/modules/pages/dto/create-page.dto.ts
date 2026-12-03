
import {
    IsArray,
    IsBoolean,
    IsIn,
    IsNotEmpty,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    ValidateNested,
    ArrayMinSize,
    ArrayMaxSize,
} from 'class-validator';

import { Type } from 'class-transformer';

export class CreatePageTranslationDto {
    @IsIn(['vi', 'en'], {
        message: 'Ngôn ngữ chỉ được phép là vi hoặc en',
    })
    locale!: 'vi' | 'en';

    // Slug riêng cho từng ngôn ngữ, duy nhất trong cùng ngôn ngữ (ví dụ vi: gioi-thieu, en: about).
    @IsString()
    @IsNotEmpty({ message: 'Slug không được để trống' })
    @MaxLength(255)
    @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
        message:
            'Slug chỉ được chứa chữ thường, số và dấu gạch ngang',
    })
    slug!: string;

    @IsString()
    @IsNotEmpty({ message: 'Tiêu đề không được để trống' })
    @MaxLength(255)
    title!: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    metaTitle?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    metaDescription?: string;
}

export class CreatePageDto {
    @IsOptional()
    @IsBoolean()
    isHomePage?: boolean;

    @IsArray()
    @ArrayMinSize(1, {
        message: 'Phải có ít nhất một bản dịch',
    })
    @ArrayMaxSize(2, {
        message: 'Chỉ hỗ trợ tối đa hai bản dịch VI và EN',
    })
    @ValidateNested({ each: true })
    @Type(() => CreatePageTranslationDto)
    translations!: CreatePageTranslationDto[];
}


import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsIn,
    IsInt,
    IsNotEmpty,
    IsObject,
    IsOptional,
    IsString,
    IsUrl,
    Matches,
    Max,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SectionFieldDto {
    @IsString()
    @IsNotEmpty()
    @Matches(/^[a-zA-Z][a-zA-Z0-9_]*$/)
    key!: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    label!: string;

    @IsIn([
        'text',
        'textarea',
        'richtext',
        'image',
        'url',
        'number',
        'boolean',
        'select',
        'list',
    ])
    type!:
        | 'text'
        | 'textarea'
        | 'richtext'
        | 'image'
        | 'url'
        | 'number'
        | 'boolean'
        | 'select'
        | 'list';

    @IsOptional()
    @IsBoolean()
    required?: boolean;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(50)
    @IsString({ each: true })
    options?: string[];

    // Chỉ dùng cho type "list": các trường của mỗi mục lặp lại (cho phép lồng tối đa hai cấp).
    @IsOptional()
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(20)
    @ValidateNested({ each: true })
    @Type(() => SectionFieldDto)
    itemFields?: SectionFieldDto[];

    // Chỉ dùng cho type "list": số mục tối đa.
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(50)
    maxItems?: number;
}

export class SectionTemplateSchemaDto {
    @IsOptional()
    version?: number;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(50)
    @ValidateNested({ each: true })
    @Type(() => SectionFieldDto)
    fields!: SectionFieldDto[];
}

export class CreateSectionTemplateDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name!: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;

    @IsObject()
    @ValidateNested()
    @Type(() => SectionTemplateSchemaDto)
    schema!: SectionTemplateSchemaDto;

    @IsOptional()
    @IsString()
    @IsUrl({ require_protocol: true })
    @MaxLength(1000)
    previewUrl?: string;
}

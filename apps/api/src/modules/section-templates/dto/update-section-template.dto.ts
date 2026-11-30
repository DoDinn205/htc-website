
import {
    IsArray,
    IsBoolean,
    IsIn,
    IsNotEmpty,
    IsObject,
    IsOptional,
    IsString,
    IsUrl,
    Matches,
    MaxLength,
    ValidateNested,
    ArrayMaxSize,
    ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateSectionFieldDto {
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
    ])
    type!:
        | 'text'
        | 'textarea'
        | 'richtext'
        | 'image'
        | 'url'
        | 'number'
        | 'boolean'
        | 'select';

    @IsOptional()
    @IsBoolean()
    required?: boolean;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(50)
    @IsString({ each: true })
    options?: string[];
}

export class UpdateSectionTemplateSchemaDto {
    @IsOptional()
    version?: number;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(50)
    @ValidateNested({ each: true })
    @Type(() => UpdateSectionFieldDto)
    fields!: UpdateSectionFieldDto[];
}

export class UpdateSectionTemplateDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;

    @IsOptional()
    @IsObject()
    @ValidateNested()
    @Type(() => UpdateSectionTemplateSchemaDto)
    schema?: UpdateSectionTemplateSchemaDto;

    @IsOptional()
    @IsString()
    @IsUrl({ require_protocol: true })
    @MaxLength(1000)
    previewUrl?: string;
}

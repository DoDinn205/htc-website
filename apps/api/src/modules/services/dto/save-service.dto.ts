import { Type } from 'class-transformer';
import {
    ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional,
    IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { GalleryImageDto } from '../../../common/dto/gallery-image.dto';

export class ServiceTranslationDto {
    @IsIn(['vi', 'en'], { message: 'Ngôn ngữ chỉ được phép là vi hoặc en' })
    locale!: 'vi' | 'en';

    @IsString() @IsNotEmpty({ message: 'Slug không được để trống' }) @MaxLength(255)
    @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug chỉ được chứa chữ thường, số và dấu gạch ngang' })
    slug!: string;

    @IsString() @IsNotEmpty({ message: 'Tên dịch vụ không được để trống' }) @MaxLength(255)
    name!: string;

    @IsOptional() @IsString() @MaxLength(1000) summary?: string;
    @IsOptional() @IsString() @MaxLength(20000) description?: string;
}

export class SaveServiceDto {
    @IsOptional() @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

    @IsOptional() @IsInt() @Min(0) @Max(100000)
    sortOrder?: number;

    // null: bỏ ảnh đại diện
    @IsOptional() @IsUUID()
    coverImageId?: string | null;

    // Thư viện ảnh của dịch vụ, mỗi ảnh có thể kèm chú thích
    @IsOptional() @IsArray() @ArrayMaxSize(30)
    @ValidateNested({ each: true }) @Type(() => GalleryImageDto)
    images?: GalleryImageDto[];

    @IsArray() @ArrayMinSize(1, { message: 'Phải có ít nhất một bản dịch' }) @ArrayMaxSize(2)
    @ValidateNested({ each: true }) @Type(() => ServiceTranslationDto)
    translations!: ServiceTranslationDto[];
}

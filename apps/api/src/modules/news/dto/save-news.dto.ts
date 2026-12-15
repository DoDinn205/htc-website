import { Type } from 'class-transformer';
import {
    ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsNotEmpty, IsOptional,
    IsString, IsUUID, Matches, MaxLength, ValidateNested,
} from 'class-validator';

import { GalleryImageDto } from '../../../common/dto/gallery-image.dto';

export class NewsTranslationDto {
    @IsIn(['vi', 'en'], { message: 'Ngôn ngữ chỉ được phép là vi hoặc en' })
    locale!: 'vi' | 'en';

    @IsString() @IsNotEmpty({ message: 'Slug không được để trống' }) @MaxLength(255)
    @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug chỉ được chứa chữ thường, số và dấu gạch ngang' })
    slug!: string;

    @IsString() @IsNotEmpty({ message: 'Tiêu đề không được để trống' }) @MaxLength(255)
    title!: string;

    @IsOptional() @IsString() @MaxLength(1000) excerpt?: string;

    // HTML đơn giản, được lọc ở server trước khi lưu
    @IsString() @IsNotEmpty({ message: 'Nội dung không được để trống' }) @MaxLength(200000)
    content!: string;

    @IsOptional() @IsString() @MaxLength(255) metaTitle?: string;
    @IsOptional() @IsString() @MaxLength(500) metaDescription?: string;
}

export class SaveNewsDto {
    @IsOptional() @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

    // Mục tin (chọn một hoặc nhiều): COMPANY (tin công ty), PROJECT (tin công trình), MARKET (tin thị trường)
    @IsOptional() @IsArray() @ArrayMinSize(1, { message: 'Chọn ít nhất một mục tin' }) @ArrayMaxSize(3)
    @IsIn(['COMPANY', 'PROJECT', 'MARKET'], { each: true, message: 'Mục tin không hợp lệ' })
    topics?: ('COMPANY' | 'PROJECT' | 'MARKET')[];

    // null: bỏ ảnh bìa
    @IsOptional() @IsUUID()
    coverImageId?: string | null;

    // Ngày đăng. Đặt ngày tương lai để hẹn giờ hiển thị; bỏ trống thì lấy lúc xuất bản
    @IsOptional() @IsDateString()
    publishedAt?: string | null;

    // Thư viện ảnh của bài viết, mỗi ảnh có một đoạn chú thích
    @IsOptional() @IsArray() @ArrayMaxSize(50)
    @ValidateNested({ each: true }) @Type(() => GalleryImageDto)
    images?: GalleryImageDto[];

    @IsArray() @ArrayMinSize(1, { message: 'Phải có ít nhất một bản dịch' }) @ArrayMaxSize(2)
    @ValidateNested({ each: true }) @Type(() => NewsTranslationDto)
    translations!: NewsTranslationDto[];
}

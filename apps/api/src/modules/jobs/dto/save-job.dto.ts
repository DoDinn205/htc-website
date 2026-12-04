import { Type } from 'class-transformer';
import {
    ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsNotEmpty, IsOptional,
    IsString, Matches, MaxLength, ValidateNested,
} from 'class-validator';

export class JobTranslationDto {
    @IsIn(['vi', 'en'], { message: 'Ngôn ngữ chỉ được phép là vi hoặc en' })
    locale!: 'vi' | 'en';

    @IsString() @IsNotEmpty({ message: 'Slug không được để trống' }) @MaxLength(255)
    @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug chỉ được chứa chữ thường, số và dấu gạch ngang' })
    slug!: string;

    @IsString() @IsNotEmpty({ message: 'Vị trí tuyển dụng không được để trống' }) @MaxLength(255)
    title!: string;

    @IsOptional() @IsString() @MaxLength(255) department?: string;
    @IsOptional() @IsString() @MaxLength(255) location?: string;
    @IsOptional() @IsString() @MaxLength(100) employmentType?: string;

    // HTML đơn giản, được lọc ở server trước khi lưu
    @IsString() @IsNotEmpty({ message: 'Mô tả công việc không được để trống' }) @MaxLength(100000)
    description!: string;
}

export class SaveJobDto {
    @IsOptional() @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

    // Hạn nộp hồ sơ; null hoặc bỏ trống là không giới hạn. Quá hạn thì tự ẩn khỏi website.
    @IsOptional() @IsDateString()
    expiresAt?: string | null;

    @IsArray() @ArrayMinSize(1, { message: 'Phải có ít nhất một bản dịch' }) @ArrayMaxSize(2)
    @ValidateNested({ each: true }) @Type(() => JobTranslationDto)
    translations!: JobTranslationDto[];
}

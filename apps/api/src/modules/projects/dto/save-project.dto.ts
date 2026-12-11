import { Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsDateString,
    IsIn,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID,
    Matches,
    Max,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator';

export class ProjectTranslationDto {
    @IsIn(['vi', 'en'], { message: 'Ngôn ngữ chỉ được phép là vi hoặc en' })
    locale!: 'vi' | 'en';

    @IsString()
    @IsNotEmpty({ message: 'Slug không được để trống' })
    @MaxLength(255)
    @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
        message: 'Slug chỉ được chứa chữ thường, số và dấu gạch ngang',
    })
    slug!: string;

    @IsString()
    @IsNotEmpty({ message: 'Tên dự án không được để trống' })
    @MaxLength(255)
    name!: string;

    @IsOptional() @IsString() @MaxLength(10000) description?: string;
    @IsOptional() @IsString() @MaxLength(255) location?: string;
    @IsOptional() @IsString() @MaxLength(255) client?: string;
    @IsOptional() @IsString() @MaxLength(100) category?: string;
    @IsOptional() @IsString() @MaxLength(255) metaTitle?: string;
    @IsOptional() @IsString() @MaxLength(500) metaDescription?: string;
}

export class ProjectMilestoneDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    title!: string;

    @IsOptional() @IsString() @MaxLength(2000) description?: string;

    @IsOptional()
    @IsDateString()
    eventDate?: string;

    // Ảnh của mốc tiến độ (từ thư viện media)
    @IsOptional() @IsUUID()
    mediaId?: string | null;
}

export class ProjectImageDto {
    @IsUUID()
    mediaId!: string;

    @IsOptional() @IsString() @MaxLength(255) caption?: string;
}

// Dùng chung cho tạo mới và cập nhật: danh sách bản dịch, mốc thời gian và thư viện ảnh
// luôn được gửi đầy đủ và thay thế toàn bộ giá trị cũ.
export class SaveProjectDto {
    @IsOptional()
    @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

    // Giai đoạn: ONGOING (đang thực hiện) hoặc COMPLETED (đã thực hiện)
    @IsOptional() @IsIn(['ONGOING', 'COMPLETED'], { message: 'Giai đoạn chỉ được phép là ONGOING hoặc COMPLETED' })
    stage?: 'ONGOING' | 'COMPLETED';

    @IsOptional() @IsBoolean() isFeatured?: boolean;

    @IsOptional()
    @IsInt()
    @Min(0)
    @Max(100000)
    sortOrder?: number;

    // null nghĩa là bỏ ảnh bìa
    @IsOptional()
    @IsUUID()
    coverImageId?: string | null;

    @IsArray()
    @ArrayMinSize(1, { message: 'Phải có ít nhất một bản dịch' })
    @ArrayMaxSize(2)
    @ValidateNested({ each: true })
    @Type(() => ProjectTranslationDto)
    translations!: ProjectTranslationDto[];

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(50)
    @ValidateNested({ each: true })
    @Type(() => ProjectMilestoneDto)
    milestones?: ProjectMilestoneDto[];

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(60)
    @ValidateNested({ each: true })
    @Type(() => ProjectImageDto)
    images?: ProjectImageDto[];
}

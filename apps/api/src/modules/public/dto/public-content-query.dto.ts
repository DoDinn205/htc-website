import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class PublicListQueryDto {
    @IsOptional()
    @IsIn(['vi', 'en'], { message: 'Ngôn ngữ chỉ được phép là vi hoặc en' })
    locale?: 'vi' | 'en';

    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page: number = 1;

    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48)
    limit: number = 9;

    // Lọc tin tức theo nhóm
    @IsOptional() @IsIn(['COMPANY', 'PROJECT', 'MARKET'])
    topic?: 'COMPANY' | 'PROJECT' | 'MARKET';
}

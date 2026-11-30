import { IsIn, IsOptional } from 'class-validator';

export class PublicPageQueryDto {
    @IsOptional()
    @IsIn(['vi', 'en'], {
        message: 'Ngôn ngữ chỉ được phép là vi hoặc en',
    })
    locale?: 'vi' | 'en';
}

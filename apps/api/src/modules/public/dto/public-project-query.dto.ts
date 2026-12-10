import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PublicProjectListQueryDto {
    @IsOptional()
    @IsIn(['vi', 'en'], { message: 'Ngôn ngữ chỉ được phép là vi hoặc en' })
    locale?: 'vi' | 'en';

    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page: number = 1;

    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48)
    limit: number = 12;

    @IsOptional() @IsString() @MaxLength(100)
    category?: string;

    @IsOptional() @IsIn(['ONGOING', 'COMPLETED'])
    stage?: 'ONGOING' | 'COMPLETED';

    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    featured?: boolean;
}

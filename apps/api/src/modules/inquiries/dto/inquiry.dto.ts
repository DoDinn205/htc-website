import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

const STATUSES = ['NEW', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'] as const;

export class QueryInquiryDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page: number = 1;

    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
    limit: number = 20;

    @IsOptional() @IsIn(STATUSES)
    status?: (typeof STATUSES)[number];

    @IsOptional() @IsString() @MaxLength(100)
    search?: string;
}

export class UpdateInquiryDto {
    @IsOptional() @IsIn(STATUSES)
    status?: (typeof STATUSES)[number];

    @IsOptional() @IsString() @MaxLength(5000)
    adminNote?: string;
}

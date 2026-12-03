import { Type } from 'class-transformer';
import {
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUrl,
    MaxLength,
    Min,
} from 'class-validator';

export class RegisterMediaDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    publicId!: string;

    @IsUrl({ protocols: ['https'], require_protocol: true })
    @MaxLength(1000)
    secureUrl!: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    fileName?: string;

    @IsOptional()
    @IsString()
    @MaxLength(20)
    format?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    width?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    height?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    size?: number;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    altText?: string;
}

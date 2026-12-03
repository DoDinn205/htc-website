import { IsOptional, IsString, MaxLength } from 'class-validator';

export class PublishPageDto {
    @IsOptional()
    @IsString()
    @MaxLength(255)
    note?: string;
}

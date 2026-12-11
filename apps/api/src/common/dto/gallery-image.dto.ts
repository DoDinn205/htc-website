import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

// Ảnh trong thư viện của một nội dung (tin tức, dịch vụ), kèm chú thích (caption)
export class GalleryImageDto {
    @IsUUID() mediaId!: string;

    @IsOptional() @IsString() @MaxLength(500) caption?: string;
}

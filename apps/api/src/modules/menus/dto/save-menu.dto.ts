import { Type } from 'class-transformer';
import {
    ArrayMaxSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, Length, Matches, MaxLength, ValidateNested,
} from 'class-validator';

// Đường dẫn nội bộ ("/du-an"), địa chỉ http(s), mailto:, tel: hoặc neo "#..."; không cho phép javascript:, data: hay "//"
export const MENU_URL = /^(\/(?!\/)[^\s]*|https?:\/\/[^\s]+|mailto:[^\s]+|tel:[^\s]+|#[^\s]*)$/i;

export const MENU_LOCATIONS = ['header', 'footer'] as const;
export type MenuLocation = (typeof MENU_LOCATIONS)[number];

export class MenuItemDto {
    @IsIn(['vi', 'en'], { message: 'Ngôn ngữ chỉ được phép là vi hoặc en' })
    locale!: 'vi' | 'en';

    @IsString() @Length(1, 100, { message: 'Tên mục menu từ 1 đến 100 ký tự' })
    label!: string;

    @IsString() @MaxLength(500) @Matches(MENU_URL, { message: 'Liên kết không hợp lệ (dùng /đường-dẫn, http(s)://, mailto: hoặc tel:)' })
    url!: string;

    @IsOptional() @IsBoolean()
    isVisible?: boolean;
}

// Thứ tự trong mảng là thứ tự hiển thị (tính riêng cho từng ngôn ngữ)
export class SaveMenuDto {
    @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => MenuItemDto)
    items!: MenuItemDto[];
}

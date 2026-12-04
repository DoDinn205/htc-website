import { Type } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';

// Địa chỉ web đầy đủ (http/https) hoặc đường dẫn nội bộ bắt đầu bằng một dấu "/"
const URL_OR_PATH = /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/;
const PHONE = /^[0-9+().\-\s]{6,30}$/;

export class LocalizedDto {
    @IsOptional() @IsString() @MaxLength(500) vi?: string;
    @IsOptional() @IsString() @MaxLength(500) en?: string;
}

export class GeneralSettingsDto {
    @IsOptional() @ValidateNested() @Type(() => LocalizedDto) companyName?: LocalizedDto;
    @IsOptional() @ValidateNested() @Type(() => LocalizedDto) tagline?: LocalizedDto;
    @IsOptional() @ValidateNested() @Type(() => LocalizedDto) footerNote?: LocalizedDto;
}

export class ContactSettingsDto {
    @IsOptional() @ValidateNested() @Type(() => LocalizedDto) address?: LocalizedDto;
    @IsOptional() @ValidateNested() @Type(() => LocalizedDto) workingHours?: LocalizedDto;

    @IsOptional() @IsString() @Matches(PHONE, { message: 'Số điện thoại không hợp lệ' }) phone?: string;
    @IsOptional() @IsString() @Matches(PHONE, { message: 'Hotline không hợp lệ' }) hotline?: string;
    @IsOptional() @IsEmail({}, { message: 'Email không hợp lệ' }) @MaxLength(255) email?: string;
}

export class SocialSettingsDto {
    @IsOptional() @IsString() @MaxLength(500) @Matches(URL_OR_PATH, { message: 'Facebook phải là địa chỉ http(s)' }) facebook?: string;
    @IsOptional() @IsString() @MaxLength(500) @Matches(URL_OR_PATH, { message: 'YouTube phải là địa chỉ http(s)' }) youtube?: string;
    @IsOptional() @IsString() @MaxLength(500) @Matches(URL_OR_PATH, { message: 'LinkedIn phải là địa chỉ http(s)' }) linkedin?: string;
    @IsOptional() @IsString() @MaxLength(500) @Matches(URL_OR_PATH, { message: 'Zalo phải là địa chỉ http(s)' }) zalo?: string;
}

export class BrandingSettingsDto {
    @IsOptional() @IsString() @MaxLength(1000) @Matches(URL_OR_PATH, { message: 'Logo phải là địa chỉ http(s) hoặc đường dẫn bắt đầu bằng /' }) logoUrl?: string;
}

// Mỗi nhóm được gửi lên sẽ thay thế toàn bộ nhóm đó; nhóm không gửi giữ nguyên.
export class SaveSettingsDto {
    @IsOptional() @ValidateNested() @Type(() => GeneralSettingsDto) general?: GeneralSettingsDto;
    @IsOptional() @ValidateNested() @Type(() => ContactSettingsDto) contact?: ContactSettingsDto;
    @IsOptional() @ValidateNested() @Type(() => SocialSettingsDto) social?: SocialSettingsDto;
    @IsOptional() @ValidateNested() @Type(() => BrandingSettingsDto) branding?: BrandingSettingsDto;
}

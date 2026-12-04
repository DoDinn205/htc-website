import {
    IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Length, Matches, MaxLength,
} from 'class-validator';

export class ContactDto {
    @IsString() @Length(2, 120, { message: 'Họ tên phải từ 2 đến 120 ký tự' })
    fullName!: string;

    @IsEmail({}, { message: 'Email không hợp lệ' }) @MaxLength(255)
    email!: string;

    @IsOptional() @IsString() @MaxLength(30)
    @Matches(/^[0-9+().\-\s]{6,30}$/, { message: 'Số điện thoại không hợp lệ' })
    phone?: string;

    @IsOptional() @IsString() @MaxLength(200)
    subject?: string;

    @IsString() @IsNotEmpty() @Length(10, 5000, { message: 'Nội dung phải từ 10 đến 5000 ký tự' })
    message!: string;

    @IsIn(['vi', 'en'])
    locale!: 'vi' | 'en';

    // Ô ẩn (honeypot): người dùng thật không thấy nên luôn để trống; bot thường điền vào.
    @IsOptional() @IsString() @MaxLength(200)
    website?: string;
}

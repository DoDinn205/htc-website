
import {
    IsEmail,
    IsString,
    MinLength,
    MaxLength,
    IsUUID,
} from 'class-validator';

export class CreateUserDto {
    @IsString()
    @MinLength(2)
    @MaxLength(100)
    fullName!: string;

    @IsEmail()
    email!: string;

    @IsString()
    @MinLength(12)
    @MaxLength(72)
    password!: string;

    @IsUUID()
    roleId!: string;
}

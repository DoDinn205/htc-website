
import {
    IsEmail,
    IsOptional,
    IsString,
    MinLength,
    MaxLength,
    IsUUID,
    IsIn,
} from 'class-validator';

export class UpdateUserDto {
    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(100)
    fullName?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsUUID()
    roleId?: string;

    @IsOptional()
    @IsIn(['ACTIVE', 'INACTIVE', 'LOCKED'])
    status?: 'ACTIVE' | 'INACTIVE' | 'LOCKED';
}

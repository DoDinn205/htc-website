
import {
    ArrayMinSize,
    ArrayMaxSize,
    IsArray,
    IsInt,
    IsUUID,
    Min,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SectionOrderItemDto {
    @IsUUID()
    id!: string;

    @IsInt()
    @Min(0)
    sortOrder!: number;
}

export class UpdateSectionOrderDto {
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(100)
    @ValidateNested({ each: true })
    @Type(() => SectionOrderItemDto)
    items!: SectionOrderItemDto[];
}

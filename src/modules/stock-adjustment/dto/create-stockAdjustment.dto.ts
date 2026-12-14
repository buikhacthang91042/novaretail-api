import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Trim } from 'src/shared/common';

export class CreateStockAdjustmentItemDto {
  @IsUUID()
  variantId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  actualQuantity!: number;
}

export class CreateStockAdjustmentDto {
  @IsUUID()
  warehouseId!: string;

  @IsString()
  @Trim()
  @MinLength(1)
  @MaxLength(100)
  reason!: string;

  @IsOptional()
  @IsString()
  @Trim()
  @MaxLength(100)
  note?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique((item: CreateStockAdjustmentItemDto) => item.variantId)
  @ValidateNested({ each: true })
  @Type(() => CreateStockAdjustmentItemDto)
  items!: CreateStockAdjustmentItemDto[];
}

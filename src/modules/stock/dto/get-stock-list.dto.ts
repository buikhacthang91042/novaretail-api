import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { Trim } from 'src/shared/common';

export class GetListStockDto {
  @IsOptional()
  @IsUUID()
  @Trim()
  warehouseId?: string;

  @IsOptional()
  @IsUUID()
  @Trim()
  variantId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @IsOptional()
  @IsString()
  @Trim()
  search?: string;
}

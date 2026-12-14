import { StockAdjustmentStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Trim } from 'src/shared/common';

// enum StockAjustmentStatus {
//   DRAFT = 'DRAFT',
//   PENDING = 'PENDING',
//   APPROVED = 'APPROVED',
//   COMPLETED = 'COMPLETED',
//   CANCELLED = 'CANCELLED',
// }

export class GetStockAdjustmentListDto {
  @IsUUID()
  @IsOptional()
  warehouseId?: string;

  @IsEnum(StockAdjustmentStatus)
  @IsOptional()
  status?: StockAdjustmentStatus;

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
  @Max(500)
  search?: string;
}

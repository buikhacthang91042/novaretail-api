import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Trim } from 'src/shared/common';

export class CreateWarehouseDto {
  @IsUUID()
  @IsNotEmpty()
  branchId!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  @Trim()
  @MaxLength(150)
  description?: string;
}

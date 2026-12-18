import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { StockAdjustmentService } from './stockAdjustment.service';
import { type Request } from 'express';
import { GetStockAdjustmentListDto } from './dto/get-stockAdjustment-list.dto';
import { CreateStockAdjustmentDto } from './dto/create-stockAdjustment.dto';
import { AuthGuard } from 'src/guards/auth.guard';
import { PermissionGuard } from 'src/guards/permission.guard';
import { Permissions } from '../auth/decorators/permission.decorator';

@Controller('stock-adjustment')
export class StockAdjusmentController {
  constructor(private readonly stockAjustmentService: StockAdjustmentService) {}

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('stockAdjustment.read')
  async getStockAdjustmentList(
    @Query() query: GetStockAdjustmentListDto,
    @Req() request: Request,
  ) {
    const userId = request.user.sub;
    return this.stockAjustmentService.getStockAdjustmentList(query, userId);
  }

  @Post()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('stockAdjustment.create')
  async createStockAdjustment(
    @Body() body: CreateStockAdjustmentDto,
    @Req() request: Request,
  ) {
    const userId = request.user.sub;
    return this.stockAjustmentService.createStockAdjustment(body, userId);
  }

  @Patch(':id/confirm')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('stockAdjustment.update')
  async confirmStockAdjustment(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: Request,
  ) {
    const userId = request.user.sub;
    return this.stockAjustmentService.confirmStockAdjustment(id, userId);
  }
}

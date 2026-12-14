import { Query, Req } from '@nestjs/common';
import { StockAdjustmentService } from './stockAdjustment.service';
import { type Request } from 'express';
import { GetStockAdjustmentListDto } from './dto/get-stockAdjustment-list.dto';

export class StockAdjusmentController {
  constructor(private readonly stockAjustmentService: StockAdjustmentService) {}
  async getStockAdjustmentList(
    @Query() query: GetStockAdjustmentListDto,
    @Req() request: Request,
  ) {
    const userId = request.user.sub;
    return this.stockAjustmentService.getStockAdjustmentList(query, userId);
  }
}

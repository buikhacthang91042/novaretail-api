import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { StockService } from './stock.service';
import { GetListStockDto } from './dto/get-stock-list.dto';
import { type Request } from 'express';
import { PermissionGuard } from 'src/guards/permission.guard';
import { AuthGuard } from 'src/guards/auth.guard';
import { Permissions } from '../auth/decorators/permission.decorator';

@Controller('stock')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('stock.read')
  async getStockList(@Query() query: GetListStockDto, @Req() request: Request) {
    const userId = request.user.sub;
    return this.stockService.getListStock(query, userId);
  }

  @Get(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('stock.read')
  async getStockDetail(@Param('id') id: string, @Req() request: Request) {
    const userId = request.user.sub;
    return this.stockService.getStockDetail(id, userId);
  }
}

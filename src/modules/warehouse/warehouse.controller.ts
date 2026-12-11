import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/guards/auth.guard';
import { PermissionGuard } from 'src/guards/permission.guard';
import { Permissions } from '../auth/decorators/permission.decorator';
import { getWareHouseDto } from './dto/get-warehouse.dto';
import { type Request } from 'express';
import { WarehouseService } from './warehouse.service';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';

@Controller('warehouses')
export class WarehouseController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('warehouse.read')
  async getWarehouse(@Query() query: getWareHouseDto, @Req() request: Request) {
    const userId = request.user.sub;
    return this.warehouseService.getWarehouse(query, userId);
  }

  @Post()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('warehouse.create')
  async createWarehouse(
    @Body() body: CreateWarehouseDto,
    @Req() request: Request,
  ) {
    const userId = request.user.sub;
    return this.warehouseService.createWarehouse(body, userId);
  }

  @Get(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('warehouse.read')
  async getWarehouseDetail(@Param('id') id: string, @Req() request: Request) {
    const userId = request.user.sub;
    return this.warehouseService.getWarehouseDetail(id, userId);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('warehouse.update')
  async updateWarehouse(
    @Param('id') id: string,
    @Body() body: UpdateWarehouseDto,
    @Req() request: Request,
  ) {
    const userId = request.user.sub;
    return this.warehouseService.updateWarehouse(id, body, userId);
  }

  @Patch(':id/deactivate')
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('warehouse.update')
  async deactivateWarehouse(@Param('id') id: string, @Req() request: Request) {
    const userId = request.user.sub;
    return this.warehouseService.deactivateWarehouse(id, userId);
  }
}

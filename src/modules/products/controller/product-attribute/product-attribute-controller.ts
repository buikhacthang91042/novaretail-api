import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ProductAttributeService } from '../../service/product-attribute/product-attribute.service';
import { GetProductAttributeDto } from '../../dto/product-attribute/get-product-attribute.dto';
import { AuthGuard } from 'src/guards/auth.guard';
import { PermissionGuard } from 'src/guards/permission.guard';
import { Permissions } from 'src/modules/auth/decorators/permission.decorator';

@Controller('product-attributes')
export class ProductAttributeController {
  constructor(
    private readonly productAttributeService: ProductAttributeService,
  ) {}

  @Get()
  @UseGuards(AuthGuard, PermissionGuard)
  @Permissions('productAttribute.read')
  async getProductAttributeList(@Query() query: GetProductAttributeDto) {
    return this.productAttributeService.getProductAttributeList(query);
  }
}

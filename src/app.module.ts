import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { ProductModule } from './modules/products/product.module';
import { BrandModule } from './modules/brands/brands.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { WarehouseModule } from './modules/warehouse/warehouse.module';
import { StockModule } from './modules/stock/stock.module';
import { StockAdjusmentModule } from './modules/stock-adjustment/stockAdjustment.module';
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AuthModule,
    ProductModule,
    BrandModule,
    CategoriesModule,
    PrismaModule,
    WarehouseModule,
    StockModule,
    StockAdjusmentModule,
  ],
})
export class AppModule {}

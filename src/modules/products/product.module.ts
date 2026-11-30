import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ProductController } from './controller/product/product.controller';
import { ProductService } from './service/product/product.service';
import { JwtModule } from '@nestjs/jwt';
import { ProductVariantController } from './controller/product-variant/product-variant-controller';
import { ProductVariantService } from './service/product-variant/product-variant.service';
import { ProductAttributeController } from './controller/product-attribute/product-attribute-controller';
import { ProductAttributeService } from './service/product-attribute/product-attribute.service';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: 'your-secret-key',
      signOptions: {
        expiresIn: '15m',
      },
    }),
  ],
  controllers: [
    ProductController,
    ProductVariantController,
    ProductAttributeController,
  ],
  providers: [ProductService, ProductVariantService, ProductAttributeService],
})
export class ProductModule {}

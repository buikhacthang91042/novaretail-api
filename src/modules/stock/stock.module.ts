import { Module } from '@nestjs/common';
import { StockController } from './stock.controller';
import { StockService } from './stock.service';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module';
import { TenantModule } from 'src/shared/tenant/tenant.module';

@Module({
  imports: [
    PrismaModule,
    TenantModule,
    JwtModule.register({
      secret: 'your-secret-key',
      signOptions: {
        expiresIn: '15m',
      },
    }),
  ],
  controllers: [StockController],
  providers: [StockService],
})
export class StockModule {}

import { Module } from '@nestjs/common';
import { StockAdjusmentController } from './stockAdjustment.controller';
import { StockAdjustmentService } from './stockAdjustment.service';
import { PrismaModule } from '../prisma/prisma.module';
import { TenantModule } from 'src/shared/tenant/tenant.module';
import { JwtModule } from '@nestjs/jwt';
import { DocumentSequenceModule } from 'src/shared/document_sequence/document-sequence.module';

@Module({
  imports: [
    PrismaModule,
    TenantModule,
    DocumentSequenceModule,
    JwtModule.register({
      secret: 'your-secret-key',
      signOptions: {
        expiresIn: '15m',
      },
    }),
  ],
  controllers: [StockAdjusmentController],
  providers: [StockAdjustmentService],
})
export class StockAdjusmentModule {}

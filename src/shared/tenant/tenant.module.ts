import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/modules/prisma/prisma.module';
import { TenantContextService } from './tenant-context.service';

@Module({
  imports: [PrismaModule],
  providers: [TenantContextService],
  exports: [TenantContextService],
})
export class TenantModule {}

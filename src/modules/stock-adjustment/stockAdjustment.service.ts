import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContextService } from 'src/shared/tenant/tenant-context.service';
import { GetStockAdjustmentListDto } from './dto/get-stockAdjustment-list.dto';
import { Prisma } from '@prisma/client';
import { CreateStockAdjustmentDto } from './dto/create-stockAdjustment.dto';
import { DocumentSequenceService } from 'src/shared/document_sequence/document-sequence.service';

@Injectable()
export class StockAdjustmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantSerivce: TenantContextService,
    private readonly documentSequenceService: DocumentSequenceService,
  ) {}

  async getStockAdjustmentList(
    query: GetStockAdjustmentListDto,
    userId: string,
  ) {
    const tenant = await this.tenantSerivce.getTenantContext(userId);
    const { search, status, warehouseId } = query;
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const where: Prisma.StockAdjustmentWhereInput = {
      deletedAt: null,
      warehouse: {
        is: {
          deletedAt: null,
          branch: {
            is: {
              deletedAt: null,
              organization: {
                is: {
                  id: tenant.organizationId,
                },
              },
            },
          },
        },
      },
      ...(warehouseId && { warehouseId }),
      ...(status && { status }),
      ...(search && {
        OR: [
          {
            code: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            stockAdjustmentItems: {
              some: {
                deletedAt: null,
                variant: {
                  is: {
                    deletedAt: null,
                    OR: [
                      {
                        name: {
                          contains: search,
                          mode: 'insensitive',
                        },
                      },
                      {
                        product: {
                          is: {
                            deletedAt: null,
                            OR: [
                              {
                                code: {
                                  contains: search,
                                  mode: 'insensitive',
                                },
                              },
                              {
                                name: {
                                  contains: search,
                                  mode: 'insensitive',
                                },
                              },
                            ],
                          },
                        },
                      },
                      {
                        sku: { contains: search, mode: 'insensitive' },
                      },
                    ],
                  },
                },
              },
            },
          },
        ],
      }),
    };

    const [stockAdjustmentList, total] = await Promise.all([
      this.prisma.stockAdjustment.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          code: true,
          status: true,
          reason: true,
          createdAt: true,
          adjustedAt: true,
          warehouse: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
          stockAdjustmentItems: {
            select: {
              id: true,
            },
          },
          _count: {
            select: {
              stockAdjustmentItems: true,
            },
          },
        },
      }),
      this.prisma.stockAdjustment.count({ where }),
    ]);
    const finalStockAdjustmentData = stockAdjustmentList.map((stAj) => ({
      ...stAj,
      itemsCount: stAj._count.stockAdjustmentItems,
    }));
    return {
      data: finalStockAdjustmentData,
      meta: {
        page,
        pageSize,
        total,
        pageCount: Math.ceil(total / pageSize),
      },
    };
  }

  async createStockAdjustment(body: CreateStockAdjustmentDto, userId) {
    const tenant = await this.tenantSerivce.getTenantContext(userId);
    const existingWarehouse = await this.prisma.warehouse.findFirst({
      where: {
        deletedAt: null,
        id: body.warehouseId,
        branch: {
          is: {
            deletedAt: null,
            id: tenant.branchId,
            organization: {
              is: {
                id: tenant.organizationId,
              },
            },
          },
        },
      },
    });
    if (!existingWarehouse) {
      throw new NotFoundException('Warehouse Not Found !');
    }

    const stock = await this.prisma.stock.findMany({
      where: {
        deletedAt: null,
        warehouseId: body.warehouseId,
        variantId: {
          in: body.items.map((item) => item.variantId),
        },
      },
    });
    if (stock.length !== body.items.length) {
      throw new BadRequestException(
        'At least one variant has no stock record in the selected warehouse.',
      );
    }

    const items = body.items.map((item) => {
      const currentStock = stock.find((s) => s.variantId === item.variantId);
      if (!currentStock) {
        throw new BadRequestException('Stock Record Not Found');
      }
      const systemQuantity = currentStock.quantity;
      const actualQuantity = item.actualQuantity;
      const adjustmentQuantity = actualQuantity - systemQuantity;
      return {
        variant: {
          connect: {
            id: item.variantId,
          },
        },
        systemQuantity,
        actualQuantity,
        adjustmentQuantity,
      };
    });
    const createStockAdjustment = await this.prisma.$transaction(async (tx) => {
      const uniqueCode = await this.documentSequenceService.generateCode(
        tx,
        tenant.organizationId,
        tenant.branchId,
        'STOCK_ADJUSTMENT',
      );
      return await tx.stockAdjustment.create({
        data: {
          code: uniqueCode,
          reason: body.reason,
          warehouseId: body.warehouseId,
          stockAdjustmentItems: {
            create: items,
          },
        },
      });
    });
    return createStockAdjustment;
  }
}

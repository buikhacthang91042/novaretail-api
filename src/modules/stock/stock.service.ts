import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GetListStockDto } from './dto/get-stock-list.dto';
import { Prisma } from '@prisma/client';
import { TenantContextService } from 'src/shared/tenant/tenant-context.service';

@Injectable()
export class StockService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  async getListStock(query: GetListStockDto, userId: string) {
    const tenant = await this.tenantContext.getTenantContext(userId);
    const { search, variantId, warehouseId } = query;
    const pageSize = query.pageSize ?? 20;
    const page = query.page ?? 1;
    const skip = (page - 1) * pageSize;
    const where: Prisma.StockWhereInput = {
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
          ...(warehouseId && { id: warehouseId }),
        },
      },
      variant: {
        is: {
          deletedAt: null,
          product: {
            is: {
              deletedAt: null,
            },
          },
          ...(variantId && { id: variantId }),
          ...(search && {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
              {
                sku: {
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
            ],
          }),
        },
      },
    };

    const [stockList, total] = await Promise.all([
      this.prisma.stock.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          quantity: true,
          reservedQuantity: true,
          createdAt: true,
          updatedAt: true,
          warehouse: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
          variant: {
            select: {
              id: true,
              sku: true,
              name: true,
              sellingPrice: true,
              costPrice: true,
              product: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
        },
      }),

      this.prisma.stock.count({ where }),
    ]);
    const finalData = stockList.map((stock) => ({
      ...stock,
      availableQuantity: stock.quantity - stock.reservedQuantity,
    }));
    return {
      data: finalData,
      meta: {
        page,
        pageSize,
        total,
        pageCount: Math.ceil(total / pageSize),
      },
    };
  }

  async getStockDetail(id: string, userId: string) {
    const tenant = await this.tenantContext.getTenantContext(userId);
    const existingStock = await this.prisma.stock.findUnique({
      where: {
        id,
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
        variant: {
          is: {
            deletedAt: null,
            product: {
              is: {
                deletedAt: null,
              },
            },
          },
        },
      },
      select: {
        id: true,
        quantity: true,
        reservedQuantity: true,
        createdAt: true,
        updatedAt: true,
        warehouse: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        variant: {
          select: {
            id: true,
            name: true,
            sku: true,
            product: {
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
          },
        },
      },
    });
    if (!existingStock) {
      throw new NotFoundException('Stock Not Found !');
    }
    const finalDetail = {
      ...existingStock,
      availableQuantity:
        existingStock.quantity - existingStock.reservedQuantity,
    };
    return {
      data: finalDetail,
    };
  }
}

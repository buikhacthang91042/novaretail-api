import { Prisma } from '@prisma/client';
import { GetProductAttributeDto } from '../../dto/product-attribute/get-product-attribute.dto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/modules/prisma/prisma.service';

@Injectable()
export class ProductAttributeService {
  constructor(private readonly prisma: PrismaService) {}

  async getProductAttributeList(query: GetProductAttributeDto) {
    const { search } = query;
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const where: Prisma.ProductAttributeWhereInput = {
      deletedAt: null,
      ...(search && {
        OR: [
          {
            name: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            code: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };
    const [attributeList, total] = await Promise.all([
      this.prisma.productAttribute.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          name: 'asc',
        },
        select: {
          id: true,
          name: true,
        },
      }),
      this.prisma.productAttribute.count({ where }),
    ]);
    return {
      data: attributeList,
      meta: {
        page,
        pageSize,
        total,
        pageCount: Math.ceil(total / pageSize),
      },
    };
  }
}

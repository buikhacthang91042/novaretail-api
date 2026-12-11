import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContextService } from 'src/shared/tenant/tenant-context.service';
import { getWareHouseDto } from './dto/get-warehouse.dto';
import { Prisma } from '@prisma/client';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';

@Injectable()
export class WarehouseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContextService,
  ) {}

  async getWarehouse(query: getWareHouseDto, userId: string) {
    const tenant = await this.tenantContext.getTenantContext(userId);
    const organizationId = tenant.organizationId;
    const { branchId, search, status } = query;
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const where: Prisma.WarehouseWhereInput = {
      deletedAt: null,
      branch: {
        is: {
          organizationId,
          deletedAt: null,
        },
      },
      ...(query.branchId && { branchId }),
      ...(query.status && { status }),
      ...(query.search && {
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
    const [warehouseList, total] = await Promise.all([
      this.prisma.warehouse.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          code: true,
          name: true,
          description: true,
          status: true,
          branch: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.warehouse.count({ where }),
    ]);
    return {
      data: warehouseList,
      meta: {
        page,
        pageSize,
        total: total,
        pageCount: Math.ceil(total / pageSize),
      },
    };
  }

  async createWarehouse(body: CreateWarehouseDto, userId: string) {
    try {
      const tenant = await this.tenantContext.getTenantContext(userId);
      const { branchId, name, description } = body;
      const checkOrgBranch = await this.prisma.organization.findUnique({
        where: {
          deletedAt: null,
          status: 'ACTIVE',
          id: tenant.organizationId,
          branches: {
            some: {
              id: branchId,
              status: 'ACTIVE',
              deletedAt: null,
            },
          },
        },
        select: {
          code: true,
          branches: {
            where: {
              id: branchId,
              status: 'ACTIVE',
              deletedAt: null,
            },
            select: {
              code: true,
            },
          },
        },
      });
      if (!checkOrgBranch) {
        throw new NotFoundException(
          'Branch Is Not Existed In Your Organization !',
        );
      }
      const prefix = `${checkOrgBranch.code}-WH-${checkOrgBranch.branches[0].code}-`;
      const lastWarehouse = await this.prisma.warehouse.findFirst({
        where: {
          branchId,
        },
        orderBy: {
          code: 'desc',
        },
        select: {
          code: true,
        },
      });
      const lastNumber = lastWarehouse
        ? Number(lastWarehouse.code.split('-').pop())
        : 0;
      const nextNumber = String(lastNumber + 1).padStart(3, '0');
      const generateCode = `${prefix}${nextNumber}`;
      const newWarehouse = await this.prisma.warehouse.create({
        data: {
          code: generateCode,
          name,
          branchId,
          description,
        },
      });
      return { data: newWarehouse };
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Warehouse Code Is Existed !');
      }
      throw error;
    }
  }

  async getWarehouseDetail(id: string, userId: string) {
    const tenant = await this.tenantContext.getTenantContext(userId);
    const warehouseDetail = await this.prisma.warehouse.findFirst({
      where: {
        id,
        deletedAt: null,
        branch: {
          is: {
            organizationId: tenant.organizationId,
            deletedAt: null,
          },
        },
      },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        status: true,
        branch: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!warehouseDetail) {
      throw new NotFoundException('Warehouse Is Not Existed !');
    }
    return {
      data: warehouseDetail,
    };
  }

  async updateWarehouse(id: string, body: UpdateWarehouseDto, userId: string) {
    const tenant = await this.tenantContext.getTenantContext(userId);
    const existingWarehouse = await this.prisma.warehouse.findFirst({
      where: {
        id,
        deletedAt: null,
        branch: {
          is: {
            organizationId: tenant.organizationId,
            deletedAt: null,
          },
        },
      },
    });

    if (!existingWarehouse) {
      throw new NotFoundException('Warehouse Is Not Existed !');
    }
    const fieldsUpdate: {
      name?: string;
      description?: string;
    } = {};

    if (body.name !== undefined && body.name !== existingWarehouse.name) {
      fieldsUpdate.name = body.name;
    }
    if (
      body.description !== undefined &&
      body.description !== existingWarehouse.description
    ) {
      fieldsUpdate.description = body.description;
    }

    if (Object.keys(fieldsUpdate).length === 0) {
      throw new BadRequestException('No Fields To Update');
    }
    const updateWarehouse = await this.prisma.warehouse.update({
      where: {
        id,
      },
      data: fieldsUpdate,
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        status: true,
        branch: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });
    return {
      data: updateWarehouse,
    };
  }
  async deactivateWarehouse(id: string, userId: string) {
    const tenant = await this.tenantContext.getTenantContext(userId);
    const existingWarehouse = await this.prisma.warehouse.findFirst({
      where: {
        id,
        deletedAt: null,
        status: 'ACTIVE',
        branch: {
          is: {
            organizationId: tenant.organizationId,
            deletedAt: null,
          },
        },
      },
      select: {
        stocks: {
          where: {
            quantity: {
              gt: 0,
            },
          },
        },
      },
    });
    if (!existingWarehouse) {
      throw new NotFoundException('Warehouse Is Not Existed !');
    }
    if (existingWarehouse.stocks.length > 0) {
      throw new BadRequestException(
        'Stock Is Still Available In The Warehouse',
      );
    }
    const deactiveWarehouse = await this.prisma.warehouse.update({
      where: {
        id,
        deletedAt: null,
      },
      data: {
        status: 'INACTIVE',
      },
    });
    return deactiveWarehouse;
  }
}

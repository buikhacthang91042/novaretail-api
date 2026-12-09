import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/modules/prisma/prisma.service';

@Injectable()
export class TenantContextService {
  constructor(private readonly prisma: PrismaService) {}

  async getTenantContext(userId: string): Promise<{
    userId: string;
    organizationId: string;
    branchId: string;
  }> {
    if (!userId) {
      throw new UnauthorizedException('Invalid User ID');
    }
    const existingUser = await this.prisma.user.findUnique({
      where: {
        deletedAt: null,
        id: userId,
        status: 'ACTIVE',
        employee: {
          is: {
            deletedAt: null,
            status: 'ACTIVE',
            branch: {
              deletedAt: null,
              status: 'ACTIVE',
              organization: {
                deletedAt: null,
                status: 'ACTIVE',
              },
            },
          },
        },
      },
      select: {
        employee: {
          select: {
            branch: {
              select: {
                id: true,
                organization: {
                  select: {
                    id: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!existingUser) {
      throw new UnauthorizedException('Unauthorized');
    }
    return {
      userId,
      branchId: existingUser.employee.branch.id,
      organizationId: existingUser.employee.branch.organization.id,
    };
  }
}

import { NotFoundException } from '@nestjs/common';
import { DocumentType, Prisma } from '@prisma/client';

export class DocumentSequenceService {
  private getPrefix(documentType: DocumentType): string {
    switch (documentType) {
      case 'STOCK_ADJUSTMENT':
        return 'SA';
      case 'STOCK_TRANSFER':
        return 'ST';
      case 'PURCHASE_RECEIPT':
        return 'PR';
      default:
        throw new Error(`Unsupported document type: ${documentType}`);
    }
  }

  async generateCode(
    tx: Prisma.TransactionClient,
    organizationId: string,
    branchId: string,
    documentType: DocumentType,
  ) {
    const existingOrganization = await tx.organization.findFirst({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        id: organizationId,
      },
      select: {
        code: true,
      },
    });
    if (!existingOrganization) {
      throw new NotFoundException('Organization Not Found !');
    }

    const existingBranch = await tx.branch.findFirst({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        id: branchId,
        organization: {
          is: {
            id: organizationId,
          },
        },
      },
      select: {
        code: true,
      },
    });
    if (!existingBranch) {
      throw new NotFoundException('Branch Not Found!');
    }

    const sequence = await tx.documentSequence.upsert({
      where: {
        organizationId_branchId_documentType: {
          organizationId,
          branchId,
          documentType,
        },
      },
      create: {
        organizationId,
        branchId,
        documentType,
        currentValue: 0,
        paddingLength: 6,
        prefix: this.getPrefix(documentType),
      },
      update: {},
    });

    const updatedSequence = await tx.documentSequence.update({
      where: {
        id: sequence.id,
      },
      data: {
        currentValue: {
          increment: 1,
        },
      },
    });

    const formattedSequence = updatedSequence.currentValue
      .toString()
      .padStart(updatedSequence.paddingLength, '0');
    const code =
      existingOrganization.code +
      '-' +
      updatedSequence.prefix +
      '-' +
      existingBranch.code +
      '-' +
      formattedSequence;
    return code;
  }
}

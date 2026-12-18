import {
  DocumentType,
  Prisma,
  PrismaClient,
  ReferenceType,
  StockMovementType,
} from '@prisma/client';

type Db = PrismaClient | Prisma.TransactionClient;

export const ORG_CODE = 'NOVA';
export const SEED_PASSWORD = '1234';

/** Thời điểm theo giờ Việt Nam, ví dụ vnTime('2026-12-01', '08:00'). */
export function vnTime(date: string, time = '00:00'): Date {
  return new Date(`${date}T${time}:00+07:00`);
}

/** Giá trị cho cột @db.Date. */
export function day(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export async function getOrganization(prisma: Db) {
  const organization = await prisma.organization.findUnique({
    where: { code: ORG_CODE },
  });
  if (!organization) throw new Error(`Organization ${ORG_CODE} not found`);
  return organization;
}

export async function getBranch(prisma: Db, code: string) {
  const organization = await getOrganization(prisma);
  const branch = await prisma.branch.findUnique({
    where: {
      organizationId_code: { organizationId: organization.id, code },
    },
  });
  if (!branch) throw new Error(`Branch ${code} not found`);
  return branch;
}

export async function getEmployee(prisma: Db, employeeCode: string) {
  const employee = await prisma.employee.findFirst({
    where: { employeeCode },
    include: { user: true },
  });
  if (!employee) throw new Error(`Employee ${employeeCode} not found`);
  return employee;
}

export async function getUserByUsername(prisma: Db, username: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) throw new Error(`User ${username} not found`);
  return user;
}

export async function getVariant(prisma: Db, sku: string) {
  const variant = await prisma.productVariant.findUnique({ where: { sku } });
  if (!variant) throw new Error(`Variant ${sku} not found`);
  return variant;
}

export async function getWarehouse(prisma: Db, code: string) {
  const warehouse = await prisma.warehouse.findUnique({ where: { code } });
  if (!warehouse) throw new Error(`Warehouse ${code} not found`);
  return warehouse;
}

const PREFIX: Partial<Record<DocumentType, string>> = {
  STOCK_ADJUSTMENT: 'SA',
  STOCK_TRANSFER: 'ST',
  PURCHASE_RECEIPT: 'PR',
};

/**
 * Sinh mã chứng từ giống DocumentSequenceService (NOVA-SA-HN01-000001)
 * để bảng DocumentSequence luôn khớp với dữ liệu đã seed.
 */
export async function nextDocumentCode(
  prisma: Db,
  branchCode: string,
  documentType: DocumentType,
) {
  const prefix = PREFIX[documentType];
  if (!prefix) throw new Error(`Unsupported document type: ${documentType}`);
  const organization = await getOrganization(prisma);
  const branch = await getBranch(prisma, branchCode);
  const sequence = await prisma.documentSequence.upsert({
    where: {
      organizationId_branchId_documentType: {
        organizationId: organization.id,
        branchId: branch.id,
        documentType,
      },
    },
    create: {
      organizationId: organization.id,
      branchId: branch.id,
      documentType,
      prefix,
      currentValue: 0,
      paddingLength: 6,
    },
    update: {},
  });
  const updated = await prisma.documentSequence.update({
    where: { id: sequence.id },
    data: { currentValue: { increment: 1 } },
  });
  const number = String(updated.currentValue).padStart(
    updated.paddingLength,
    '0',
  );
  return `${organization.code}-${updated.prefix}-${branch.code}-${number}`;
}

/**
 * Ghi một biến động kho: cập nhật Stock.quantity và tạo StockMovement
 * với balanceAfter đúng bằng tồn kho sau biến động.
 */
export async function applyStockMovement(
  prisma: Db,
  params: {
    warehouseId: string;
    variantId: string;
    quantity: number; // dương: nhập, âm: xuất
    type: StockMovementType;
    referenceType?: ReferenceType;
    referenceId?: string;
    note?: string;
    createdBy: string; // userId
    createdAt: Date;
  },
) {
  const stock = await prisma.stock.upsert({
    where: {
      warehouseId_variantId: {
        warehouseId: params.warehouseId,
        variantId: params.variantId,
      },
    },
    create: {
      warehouseId: params.warehouseId,
      variantId: params.variantId,
      quantity: 0,
    },
    update: {},
  });
  const balanceAfter = stock.quantity + params.quantity;
  if (balanceAfter < 0) {
    throw new Error(
      `Stock would go negative (warehouse ${params.warehouseId}, variant ${params.variantId})`,
    );
  }
  await prisma.stock.update({
    where: { id: stock.id },
    data: { quantity: balanceAfter },
  });
  await prisma.stockMovement.create({
    data: {
      stockId: stock.id,
      type: params.type,
      quantity: params.quantity,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      note: params.note,
      balanceAfter,
      createdBy: params.createdBy,
      createdAt: params.createdAt,
    },
  });
  return balanceAfter;
}

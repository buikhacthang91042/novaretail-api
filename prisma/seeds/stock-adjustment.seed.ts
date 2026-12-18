import { PrismaClient, StockAdjustmentStatus } from '@prisma/client';
import { SKU } from './catalog.seed';
import {
  applyStockMovement,
  getEmployee,
  getVariant,
  getWarehouse,
  nextDocumentCode,
  vnTime,
} from './helpers';
import { WH } from './inventory.seed';

const adjustmentData: {
  branchCode: string;
  warehouse: string;
  status: StockAdjustmentStatus;
  reason: string;
  note?: string;
  createdAt: string;
  adjustedBy?: string; // employeeCode
  items: { sku: string; delta: number; note?: string }[];
}[] = [
  {
    branchCode: 'HN01',
    warehouse: WH.HN_MAIN,
    status: 'COMPLETED',
    reason: 'Kiểm kê định kỳ tháng 11/2026',
    createdAt: '2026-12-01',
    adjustedBy: 'NRHN3',
    items: [
      { sku: SKU.CHARGER_45W, delta: -2, note: 'Thất lạc 2 củ sạc' },
      { sku: SKU.IPADPRO_256, delta: 0 },
    ],
  },
  {
    branchCode: 'HN01',
    warehouse: WH.HN_STORE,
    status: 'DRAFT',
    reason: 'Máy trưng bày bị rơi vỡ',
    note: 'Chờ quản lý kho xác nhận',
    createdAt: '2026-12-15',
    items: [
      { sku: SKU.IP17PRO_256, delta: -1, note: 'Vỡ màn hình máy trưng bày' },
      { sku: SKU.CHARGER_45W, delta: 0 },
    ],
  },
  {
    branchCode: 'HCM01',
    warehouse: WH.HCM_MAIN,
    status: 'CANCELLED',
    reason: 'Kiểm kê đột xuất',
    note: 'Đếm nhầm, đã hủy phiếu',
    createdAt: '2026-12-13',
    items: [{ sku: SKU.AIRPODS_PRO3, delta: 1 }],
  },
];

export async function seedStockAdjustments(prisma: PrismaClient) {
  if (
    await prisma.stockAdjustment.findFirst({
      where: { reason: adjustmentData[0].reason },
    })
  ) {
    console.log('Seed Stock Adjustment: already exist, skipped');
    return;
  }

  await prisma.$transaction(async (tx) => {
    for (const a of adjustmentData) {
      const warehouse = await getWarehouse(tx, a.warehouse);
      const adjuster = a.adjustedBy
        ? await getEmployee(tx, a.adjustedBy)
        : null;
      const createdAt = vnTime(a.createdAt, '08:30');
      const adjustedAt = vnTime(a.createdAt, '17:00');

      const items: {
        variantId: string;
        systemQuantity: number;
        actualQuantity: number;
        adjustmentQuantity: number;
        note?: string;
      }[] = [];
      for (const i of a.items) {
        const variant = await getVariant(tx, i.sku);
        const stock = await tx.stock.findUniqueOrThrow({
          where: {
            warehouseId_variantId: {
              warehouseId: warehouse.id,
              variantId: variant.id,
            },
          },
        });
        items.push({
          variantId: variant.id,
          systemQuantity: stock.quantity,
          actualQuantity: stock.quantity + i.delta,
          adjustmentQuantity: i.delta,
          note: i.note,
        });
      }

      const adjustment = await tx.stockAdjustment.create({
        data: {
          code: await nextDocumentCode(tx, a.branchCode, 'STOCK_ADJUSTMENT'),
          warehouseId: warehouse.id,
          status: a.status,
          reason: a.reason,
          note: a.note,
          adjustedAt: a.status === 'COMPLETED' ? adjustedAt : null,
          adjustedBy: a.status === 'COMPLETED' ? adjuster?.id : null,
          createdAt,
          stockAdjustmentItems: {
            create: items.map((item) => ({ ...item, createdAt })),
          },
        },
      });

      if (a.status === 'COMPLETED') {
        for (const item of items) {
          if (item.adjustmentQuantity === 0) continue;
          await applyStockMovement(tx, {
            warehouseId: warehouse.id,
            variantId: item.variantId,
            quantity: item.adjustmentQuantity,
            type: 'ADJUSTMENT',
            referenceType: 'ADJUSTMENT',
            referenceId: adjustment.id,
            note: item.note,
            createdBy: adjuster!.user!.id,
            createdAt: adjustedAt,
          });
        }
      }
    }
  });

  console.log(`Seed Stock Adjustment: ${adjustmentData.length} adjustments`);
}

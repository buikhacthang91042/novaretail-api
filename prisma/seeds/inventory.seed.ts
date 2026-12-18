import {
  PrismaClient,
  PurchaseOrderStatus,
  StockTransferStatus,
} from '@prisma/client';
import { PRICE, SKU } from './catalog.seed';
import {
  applyStockMovement,
  getBranch,
  getOrganization,
  getUserByUsername,
  getVariant,
  getWarehouse,
  nextDocumentCode,
  vnTime,
} from './helpers';

export const WH = {
  HN_MAIN: 'NOVA-WH-HN01-001',
  HN_STORE: 'NOVA-WH-HN01-002',
  HCM_MAIN: 'NOVA-WH-HCM01-001',
  HCM_OLD: 'NOVA-WH-HCM01-002',
} as const;

const warehouseData = [
  {
    code: WH.HN_MAIN,
    branchCode: 'HN01',
    name: 'Kho tổng Hà Nội',
    description: 'Kho trung tâm nhận hàng từ nhà cung cấp',
  },
  {
    code: WH.HN_STORE,
    branchCode: 'HN01',
    name: 'Kho cửa hàng Hàng Bài',
    description: 'Kho bán lẻ tại cửa hàng',
  },
  {
    code: WH.HCM_MAIN,
    branchCode: 'HCM01',
    name: 'Kho tổng Hồ Chí Minh',
    description: 'Kho trung tâm khu vực phía Nam',
  },
  {
    code: WH.HCM_OLD,
    branchCode: 'HCM01',
    name: 'Kho Quận 7 (ngừng hoạt động)',
    description: 'Đã chuyển hàng về kho tổng',
    status: 'INACTIVE' as const,
  },
];

const supplierData = [
  {
    code: 'SUP001',
    name: 'Công ty TNHH Phân phối Thiết bị Số Minh Long',
    taxCode: '0109876543',
    phone: '02437770001',
    email: 'sales@minhlong.example',
    address: '88 Láng Hạ, Đống Đa, Hà Nội',
    contactName: 'Nguyễn Văn Long',
  },
  {
    code: 'SUP002',
    name: 'Công ty CP Công nghệ Viễn thông Sao Mai',
    taxCode: '0301234567',
    phone: '02839990002',
    email: 'order@saomai.example',
    address: '12 Cộng Hòa, Tân Bình, TP. Hồ Chí Minh',
    contactName: 'Trần Thị Mai',
  },
  {
    code: 'SUP003',
    name: 'Công ty TNHH Thương mại Điện tử Phương Nam',
    taxCode: '0312345678',
    phone: '02836660003',
    email: 'contact@phuongnam.example',
    address: '45 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh',
    contactName: 'Lê Hoàng Nam',
  },
  {
    code: 'SUP004',
    name: 'Công ty TNHH Phụ kiện An Khang',
    taxCode: '0105556667',
    phone: '02435550004',
    email: 'ankhang@ankhang.example',
    address: '7 Phố Huế, Hai Bà Trưng, Hà Nội',
    contactName: 'Phạm An',
    status: 'INACTIVE' as const,
    note: 'Tạm ngừng hợp tác từ 09/2026',
  },
];

const productSupplierData: {
  supplier: string;
  sku: string;
  supplierSku: string;
  extraCost?: number;
}[] = [
  { supplier: 'SUP001', sku: SKU.IP17PRO_256, supplierSku: 'ML-IP17P-256' },
  { supplier: 'SUP001', sku: SKU.IP17PRO_512, supplierSku: 'ML-IP17P-512' },
  { supplier: 'SUP001', sku: SKU.IPADPRO_256, supplierSku: 'ML-IPADP-256' },
  { supplier: 'SUP001', sku: SKU.AIRPODS_PRO3, supplierSku: 'ML-APP3' },
  { supplier: 'SUP002', sku: SKU.S26U_256, supplierSku: 'SM-S26U-256' },
  { supplier: 'SUP002', sku: SKU.S26U_512, supplierSku: 'SM-S26U-512' },
  { supplier: 'SUP002', sku: SKU.CHARGER_45W, supplierSku: 'SM-TA45' },
  { supplier: 'SUP002', sku: SKU.TAB_S10_128, supplierSku: 'SM-TABS10-128' },
  { supplier: 'SUP003', sku: SKU.XM15_256, supplierSku: 'PN-XM15-256' },
  { supplier: 'SUP003', sku: SKU.XM15_512, supplierSku: 'PN-XM15-512' },
  {
    supplier: 'SUP003',
    sku: SKU.AIRPODS_PRO3,
    supplierSku: 'PN-APP3',
    extraCost: 100000,
  },
  {
    supplier: 'SUP003',
    sku: SKU.IP17PRO_256,
    supplierSku: 'PN-IP17P-256',
    extraCost: 300000,
  },
  {
    supplier: 'SUP003',
    sku: SKU.S26U_256,
    supplierSku: 'PN-S26U-256',
    extraCost: 300000,
  },
];

type PoSeed = {
  code: string;
  branchCode: string;
  warehouse: string;
  supplier: string;
  status: PurchaseOrderStatus;
  createdBy: string; // username
  orderedAt?: string;
  expectedAt?: string;
  note?: string;
  items: { sku: string; quantity: number }[];
  receipt?: {
    status: 'RECEIVED' | 'DRAFT';
    receivedAt: string;
    receivedBy: string;
    items: { sku: string; quantity: number }[];
  };
};

const purchaseOrderData: PoSeed[] = [
  {
    code: 'NOVA-PO-HN01-000001',
    branchCode: 'HN01',
    warehouse: WH.HN_MAIN,
    supplier: 'SUP001',
    status: 'RECEIVED',
    createdBy: 'duc.tran',
    orderedAt: '2026-10-05',
    expectedAt: '2026-10-10',
    note: 'Nhập hàng Apple đợt 1 quý IV',
    items: [
      { sku: SKU.IP17PRO_256, quantity: 20 },
      { sku: SKU.IP17PRO_512, quantity: 10 },
      { sku: SKU.IPADPRO_256, quantity: 10 },
    ],
    receipt: {
      status: 'RECEIVED',
      receivedAt: '2026-10-09',
      receivedBy: 'duc.tran',
      items: [
        { sku: SKU.IP17PRO_256, quantity: 20 },
        { sku: SKU.IP17PRO_512, quantity: 10 },
        { sku: SKU.IPADPRO_256, quantity: 10 },
      ],
    },
  },
  {
    code: 'NOVA-PO-HN01-000002',
    branchCode: 'HN01',
    warehouse: WH.HN_MAIN,
    supplier: 'SUP002',
    status: 'PARTIALLY_RECEIVED',
    createdBy: 'duc.tran',
    orderedAt: '2026-10-12',
    expectedAt: '2026-10-16',
    note: 'S26 Ultra 512GB thiếu 3 máy, NCC giao bù sau',
    items: [
      { sku: SKU.S26U_256, quantity: 15 },
      { sku: SKU.S26U_512, quantity: 8 },
      { sku: SKU.CHARGER_45W, quantity: 50 },
      { sku: SKU.TAB_S10_128, quantity: 10 },
    ],
    receipt: {
      status: 'RECEIVED',
      receivedAt: '2026-10-16',
      receivedBy: 'huy.do',
      items: [
        { sku: SKU.S26U_256, quantity: 15 },
        { sku: SKU.S26U_512, quantity: 5 },
        { sku: SKU.CHARGER_45W, quantity: 50 },
        { sku: SKU.TAB_S10_128, quantity: 10 },
      ],
    },
  },
  {
    code: 'NOVA-PO-HCM01-000001',
    branchCode: 'HCM01',
    warehouse: WH.HCM_MAIN,
    supplier: 'SUP003',
    status: 'RECEIVED',
    createdBy: 'phuc.lam',
    orderedAt: '2026-10-20',
    expectedAt: '2026-10-25',
    items: [
      { sku: SKU.XM15_256, quantity: 20 },
      { sku: SKU.XM15_512, quantity: 10 },
      { sku: SKU.AIRPODS_PRO3, quantity: 30 },
      { sku: SKU.IP17PRO_256, quantity: 10 },
      { sku: SKU.S26U_256, quantity: 10 },
    ],
    receipt: {
      status: 'RECEIVED',
      receivedAt: '2026-10-24',
      receivedBy: 'ngan.huynh',
      items: [
        { sku: SKU.XM15_256, quantity: 20 },
        { sku: SKU.XM15_512, quantity: 10 },
        { sku: SKU.AIRPODS_PRO3, quantity: 30 },
        { sku: SKU.IP17PRO_256, quantity: 10 },
        { sku: SKU.S26U_256, quantity: 10 },
      ],
    },
  },
  {
    code: 'NOVA-PO-HN01-000003',
    branchCode: 'HN01',
    warehouse: WH.HN_MAIN,
    supplier: 'SUP001',
    status: 'ORDERED',
    createdBy: 'duc.tran',
    orderedAt: '2026-12-10',
    expectedAt: '2026-12-20',
    note: 'Chuẩn bị hàng cho mùa Noel',
    items: [
      { sku: SKU.AIRPODS_PRO3, quantity: 40 },
      { sku: SKU.IP17PRO_512, quantity: 5 },
    ],
    receipt: {
      status: 'DRAFT',
      receivedAt: '2026-12-15',
      receivedBy: 'huy.do',
      items: [{ sku: SKU.AIRPODS_PRO3, quantity: 40 }],
    },
  },
  {
    code: 'NOVA-PO-HCM01-000002',
    branchCode: 'HCM01',
    warehouse: WH.HCM_MAIN,
    supplier: 'SUP002',
    status: 'DRAFT',
    createdBy: 'phuc.lam',
    items: [
      { sku: SKU.S26U_512, quantity: 5 },
      { sku: SKU.CHARGER_45W, quantity: 30 },
    ],
  },
];

type TransferSeed = {
  from: string;
  to: string;
  branchCode: string;
  status: StockTransferStatus;
  requestedBy: string; // username
  approvedBy?: string;
  createdAt: string;
  approvedAt?: string;
  completedAt?: string;
  note?: string;
  items: { sku: string; quantity: number }[];
};

const supplierCost = (supplier: string, sku: string) =>
  PRICE[sku].cost +
  (productSupplierData.find((p) => p.supplier === supplier && p.sku === sku)
    ?.extraCost ?? 0);

export async function seedInventory(prisma: PrismaClient) {
  const organization = await getOrganization(prisma);
  const organizationId = organization.id;

  // Warehouses
  for (const w of warehouseData) {
    const branch = await getBranch(prisma, w.branchCode);
    await prisma.warehouse.upsert({
      where: { code: w.code },
      update: {},
      create: {
        code: w.code,
        name: w.name,
        description: w.description,
        status: w.status ?? 'ACTIVE',
        branchId: branch.id,
      },
    });
  }

  // Suppliers
  for (const s of supplierData) {
    await prisma.supplier.upsert({
      where: { organizationId_code: { organizationId, code: s.code } },
      update: {},
      create: { ...s, organizationId },
    });
  }
  const supplier = (code: string) =>
    prisma.supplier.findUniqueOrThrow({
      where: { organizationId_code: { organizationId, code } },
    });

  for (const ps of productSupplierData) {
    const variant = await getVariant(prisma, ps.sku);
    const s = await supplier(ps.supplier);
    await prisma.productSupplier.upsert({
      where: {
        variantId_supplierId: { variantId: variant.id, supplierId: s.id },
      },
      update: {},
      create: {
        variantId: variant.id,
        supplierId: s.id,
        supplierSku: ps.supplierSku,
        unitCost: supplierCost(ps.supplier, ps.sku),
      },
    });
  }

  // Phần chứng từ (PO, phiếu nhập, trả hàng, chuyển kho) chỉ seed một lần.
  if (
    await prisma.purchaseOrder.findUnique({
      where: { code: purchaseOrderData[0].code },
    })
  ) {
    console.log('Seed Inventory: documents already exist, skipped');
    return;
  }

  await prisma.$transaction(
    async (tx) => {
      // Purchase orders + receipts
      for (const po of purchaseOrderData) {
        const warehouse = await getWarehouse(tx, po.warehouse);
        const s = await supplier(po.supplier);
        const creator = await getUserByUsername(tx, po.createdBy);
        const receivedMap = new Map(
          po.receipt?.status === 'RECEIVED'
            ? po.receipt.items.map((i) => [i.sku, i.quantity])
            : [],
        );

        const order = await tx.purchaseOrder.create({
          data: {
            code: po.code,
            warehouseId: warehouse.id,
            supplierId: s.id,
            status: po.status,
            createdBy: creator.id,
            note: po.note,
            orderedAt: po.orderedAt ? vnTime(po.orderedAt, '09:00') : null,
            expectedAt: po.expectedAt ? vnTime(po.expectedAt, '17:00') : null,
            receivedAt:
              po.status === 'RECEIVED' && po.receipt
                ? vnTime(po.receipt.receivedAt, '10:00')
                : null,
            createdAt: po.orderedAt
              ? vnTime(po.orderedAt, '08:30')
              : vnTime('2026-12-14', '15:00'),
          },
        });

        const orderItems: {
          id: string;
          sku: string;
          variantId: string;
          unitCost: number;
        }[] = [];
        for (const item of po.items) {
          const variant = await getVariant(tx, item.sku);
          const unitCost = supplierCost(po.supplier, item.sku);
          const created = await tx.purchaseOrderItem.create({
            data: {
              purchaseOrderId: order.id,
              variantId: variant.id,
              quantity: item.quantity,
              receivedQuantity: receivedMap.get(item.sku) ?? 0,
              unitCost,
            },
          });
          orderItems.push({
            id: created.id,
            sku: item.sku,
            variantId: variant.id,
            unitCost,
          });
        }

        if (!po.receipt) continue;
        const receiver = await getUserByUsername(tx, po.receipt.receivedBy);
        const isReceived = po.receipt.status === 'RECEIVED';
        const receiptAt = vnTime(po.receipt.receivedAt, '10:00');
        const receipt = await tx.purchaseReceipt.create({
          data: {
            code: await nextDocumentCode(tx, po.branchCode, 'PURCHASE_RECEIPT'),
            purchaseOrderId: order.id,
            warehouseId: warehouse.id,
            status: po.receipt.status,
            receivedAt: isReceived ? receiptAt : null,
            receivedBy: receiver.id,
            createdAt: receiptAt,
          },
        });
        for (const item of po.receipt.items) {
          const orderItem = orderItems.find((o) => o.sku === item.sku)!;
          await tx.purchaseReceiptItem.create({
            data: {
              purchaseReceiptId: receipt.id,
              purchaseOrderItemId: orderItem.id,
              quantity: item.quantity,
              unitCost: orderItem.unitCost,
            },
          });
          if (isReceived) {
            await applyStockMovement(tx, {
              warehouseId: warehouse.id,
              variantId: orderItem.variantId,
              quantity: item.quantity,
              type: 'PURCHASE',
              referenceType: 'PURCHASE_ORDER',
              referenceId: order.id,
              note: `Nhập hàng theo ${receipt.code}`,
              createdBy: receiver.id,
              createdAt: receiptAt,
            });
          }
        }
      }

      // Purchase returns
      const duc = await getUserByUsername(tx, 'duc.tran');
      const huong = await getUserByUsername(tx, 'huong.nguyen');
      const hnMain = await getWarehouse(tx, WH.HN_MAIN);

      const receiptItemOf = async (poCode: string, sku: string) => {
        const variant = await getVariant(tx, sku);
        return tx.purchaseReceiptItem.findFirstOrThrow({
          where: {
            purchaseReceipt: {
              purchaseOrder: { code: poCode },
              status: 'RECEIVED',
            },
            purchaseOrderItem: { variantId: variant.id },
          },
          include: { purchaseOrderItem: true, purchaseReceipt: true },
        });
      };

      const defective = await receiptItemOf(
        'NOVA-PO-HN01-000001',
        SKU.IP17PRO_256,
      );
      const return1 = await tx.purchaseReturn.create({
        data: {
          code: 'NOVA-PRT-HN01-000001',
          purchaseOrderId: defective.purchaseReceipt.purchaseOrderId,
          warehouseId: hnMain.id,
          status: 'COMPLETED',
          reason: 'Lỗi màn hình từ nhà sản xuất',
          returnedAt: vnTime('2026-10-14', '14:00'),
          returnedBy: duc.id,
          approvedBy: huong.id,
          approvedAt: vnTime('2026-10-13', '16:00'),
          createdAt: vnTime('2026-10-13', '09:00'),
          purchaseReturnItems: {
            create: [
              {
                purchaseReceiptItemId: defective.id,
                quantity: 2,
                unitCost: defective.unitCost,
              },
            ],
          },
        },
      });
      await applyStockMovement(tx, {
        warehouseId: hnMain.id,
        variantId: defective.purchaseOrderItem.variantId,
        quantity: -2,
        type: 'RETURN_OUT',
        referenceType: 'PURCHASE_RETURN',
        referenceId: return1.id,
        note: 'Trả NCC 2 máy lỗi màn hình',
        createdBy: duc.id,
        createdAt: vnTime('2026-10-14', '14:00'),
      });

      const dented = await receiptItemOf(
        'NOVA-PO-HN01-000002',
        SKU.CHARGER_45W,
      );
      await tx.purchaseReturn.create({
        data: {
          code: 'NOVA-PRT-HN01-000002',
          purchaseOrderId: dented.purchaseReceipt.purchaseOrderId,
          warehouseId: hnMain.id,
          status: 'PENDING',
          reason: 'Hộp bị móp méo khi vận chuyển',
          createdAt: vnTime('2026-12-11', '10:00'),
          purchaseReturnItems: {
            create: [
              {
                purchaseReceiptItemId: dented.id,
                quantity: 3,
                unitCost: dented.unitCost,
              },
            ],
          },
        },
      });

      // Stock transfers
      const transfers: TransferSeed[] = [
        {
          from: WH.HN_MAIN,
          to: WH.HN_STORE,
          branchCode: 'HN01',
          status: 'COMPLETED',
          requestedBy: 'huy.do',
          approvedBy: 'duc.tran',
          createdAt: '2026-11-02',
          approvedAt: '2026-11-02',
          completedAt: '2026-11-03',
          note: 'Bổ sung hàng trưng bày cửa hàng',
          items: [
            { sku: SKU.IP17PRO_256, quantity: 8 },
            { sku: SKU.IP17PRO_512, quantity: 3 },
            { sku: SKU.IPADPRO_256, quantity: 4 },
            { sku: SKU.S26U_256, quantity: 6 },
            { sku: SKU.CHARGER_45W, quantity: 20 },
            { sku: SKU.TAB_S10_128, quantity: 3 },
          ],
        },
        {
          from: WH.HN_MAIN,
          to: WH.HCM_MAIN,
          branchCode: 'HN01',
          status: 'IN_TRANSIT',
          requestedBy: 'phuc.lam',
          approvedBy: 'duc.tran',
          createdAt: '2026-12-11',
          approvedAt: '2026-12-12',
          note: 'Điều chuyển hàng vào Nam',
          items: [
            { sku: SKU.TAB_S10_128, quantity: 3 },
            { sku: SKU.S26U_512, quantity: 2 },
          ],
        },
        {
          from: WH.HCM_MAIN,
          to: WH.HN_STORE,
          branchCode: 'HCM01',
          status: 'DRAFT',
          requestedBy: 'trang.pham',
          createdAt: '2026-12-14',
          note: 'Cửa hàng HN cần AirPods trưng bày',
          items: [{ sku: SKU.AIRPODS_PRO3, quantity: 5 }],
        },
      ];

      for (const t of transfers) {
        const from = await getWarehouse(tx, t.from);
        const to = await getWarehouse(tx, t.to);
        const requester = await getUserByUsername(tx, t.requestedBy);
        const approver = t.approvedBy
          ? await getUserByUsername(tx, t.approvedBy)
          : null;
        const items = await Promise.all(
          t.items.map(async (i) => ({
            ...i,
            variantId: (await getVariant(tx, i.sku)).id,
          })),
        );
        const transfer = await tx.stockTransfer.create({
          data: {
            code: await nextDocumentCode(tx, t.branchCode, 'STOCK_TRANSFER'),
            fromWarehouseId: from.id,
            toWarehouseId: to.id,
            status: t.status,
            requestedBy: requester.id,
            approvedBy: approver?.id,
            approvedAt: t.approvedAt ? vnTime(t.approvedAt, '11:00') : null,
            completedAt: t.completedAt ? vnTime(t.completedAt, '15:00') : null,
            note: t.note,
            createdAt: vnTime(t.createdAt, '09:00'),
            stockTransferItems: {
              create: items.map((i) => ({
                variantId: i.variantId,
                quantity: i.quantity,
                receivedQuantity: t.status === 'COMPLETED' ? i.quantity : 0,
              })),
            },
          },
        });

        // Xuất kho khi đã duyệt & đang vận chuyển / hoàn tất; nhập kho khi hoàn tất.
        if (t.status === 'IN_TRANSIT' || t.status === 'COMPLETED') {
          for (const i of items) {
            await applyStockMovement(tx, {
              warehouseId: from.id,
              variantId: i.variantId,
              quantity: -i.quantity,
              type: 'TRANSFER_OUT',
              referenceType: 'TRANSFER',
              referenceId: transfer.id,
              note: `Xuất chuyển kho ${transfer.code}`,
              createdBy: approver!.id,
              createdAt: vnTime(t.approvedAt!, '11:00'),
            });
          }
        }
        if (t.status === 'COMPLETED') {
          for (const i of items) {
            await applyStockMovement(tx, {
              warehouseId: to.id,
              variantId: i.variantId,
              quantity: i.quantity,
              type: 'TRANSFER_IN',
              referenceType: 'TRANSFER',
              referenceId: transfer.id,
              note: `Nhận chuyển kho ${transfer.code}`,
              createdBy: requester.id,
              createdAt: vnTime(t.completedAt!, '15:00'),
            });
          }
        }
      }
    },
    { timeout: 60000 },
  );

  console.log(
    `Seed Inventory: ${warehouseData.length} warehouses, ${supplierData.length} suppliers, ${purchaseOrderData.length} purchase orders`,
  );
}

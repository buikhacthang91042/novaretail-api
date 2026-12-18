import {
  PaymentMethod,
  PaymentStatus,
  PromotionConditionType,
  PromotionStatus,
  PromotionType,
  PrismaClient,
  SalesOrderStatus,
  ShipmentMethod,
  ShipmentStatus,
} from '@prisma/client';
import { PRICE, SKU } from './catalog.seed';
import {
  applyStockMovement,
  getEmployee,
  getOrganization,
  getVariant,
  getWarehouse,
  vnTime,
} from './helpers';
import { WH } from './inventory.seed';

const customerData = [
  {
    code: 'KH0000',
    name: 'Khách lẻ',
    note: 'Khách mua tại quầy không lưu thông tin',
  },
  {
    code: 'KH0001',
    name: 'Nguyễn Minh Khoa',
    phone: '0987000001',
    email: 'khoa.nguyen@example.com',
    address: '25 Tràng Tiền, Hoàn Kiếm, Hà Nội',
  },
  {
    code: 'KH0002',
    name: 'Trần Thị Lan',
    phone: '0987000002',
    email: 'lan.tran@example.com',
    address: '102 Kim Mã, Ba Đình, Hà Nội',
  },
  {
    code: 'KH0003',
    name: 'Lê Quốc Bảo',
    phone: '0987000003',
    email: 'bao.le@example.com',
    address: '18 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh',
  },
  {
    code: 'KH0004',
    name: 'Phạm Hoài Thu',
    phone: '0987000004',
    email: 'thu.pham@example.com',
    address: '9 Xuân Thủy, Cầu Giấy, Hà Nội',
  },
  {
    code: 'KH0005',
    name: 'Võ Thành Đạt',
    phone: '0987000005',
    email: 'dat.vo@example.com',
    address: '220 Nguyễn Văn Linh, Quận 7, TP. Hồ Chí Minh',
  },
  {
    code: 'KH0006',
    name: 'Công ty TNHH Giải pháp Bình Minh',
    phone: '02437000006',
    email: 'mua-hang@binhminh.example',
    address: '3 Duy Tân, Cầu Giấy, Hà Nội',
    note: 'Khách doanh nghiệp, xuất hóa đơn VAT',
  },
  {
    code: 'KH0007',
    name: 'Đặng Mỹ Linh',
    phone: '0987000007',
    address: '56 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    status: 'INACTIVE' as const,
  },
];

type PromotionSeed = {
  code: string;
  name: string;
  description: string;
  type: PromotionType;
  value: number;
  usageLimit?: number;
  startAt: string;
  endAt?: string;
  status: PromotionStatus;
  variants?: string[];
  customers?: string[];
  conditions?: { type: PromotionConditionType; value: number }[];
};

const promotionData: PromotionSeed[] = [
  {
    code: 'NOEL2026',
    name: 'Giáng sinh rộn ràng 2026',
    description: 'Giảm 5% cho Galaxy S26 Ultra',
    type: 'PERCENTAGE',
    value: 5,
    usageLimit: 100,
    startAt: '2026-12-01',
    endAt: '2026-12-31',
    status: 'ACTIVE',
    variants: [SKU.S26U_256, SKU.S26U_512],
    conditions: [{ type: 'MIN_ORDER_AMOUNT', value: 10000000 }],
  },
  {
    code: 'NEWCUST200K',
    name: 'Ưu đãi khách hàng mới',
    description: 'Giảm 200.000đ cho đơn đầu tiên',
    type: 'FIXED_AMOUNT',
    value: 200000,
    usageLimit: 500,
    startAt: '2026-11-01',
    status: 'ACTIVE',
    customers: ['KH0003', 'KH0004'],
    conditions: [{ type: 'MIN_QUANTITY', value: 1 }],
  },
  {
    code: 'BLACKFRIDAY2026',
    name: 'Black Friday 2026',
    description: 'Giảm 10% phụ kiện',
    type: 'PERCENTAGE',
    value: 10,
    startAt: '2026-11-27',
    endAt: '2026-11-30',
    status: 'EXPIRED',
    variants: [SKU.AIRPODS_PRO3, SKU.CHARGER_45W],
  },
  {
    code: 'TET2027',
    name: 'Tết Đinh Mùi 2027',
    description: 'Giảm 1.000.000đ cho iPhone 17 Pro',
    type: 'FIXED_AMOUNT',
    value: 1000000,
    usageLimit: 200,
    startAt: '2027-01-25',
    endAt: '2027-02-15',
    status: 'DRAFT',
    variants: [SKU.IP17PRO_256, SKU.IP17PRO_512],
    conditions: [{ type: 'MIN_ORDER_AMOUNT', value: 20000000 }],
  },
];

type OrderSeed = {
  code: string;
  customer: string;
  warehouse: string;
  status: SalesOrderStatus;
  createdBy: string; // employeeCode
  createdAt: string;
  time: string;
  note?: string;
  items: { sku: string; quantity: number }[];
  promotion?: string;
  payments?: {
    method: PaymentMethod;
    status: PaymentStatus;
    amount?: number;
    referenceCode?: string;
  }[];
  shipment?: {
    method: ShipmentMethod;
    status: ShipmentStatus;
    recipientName: string;
    recipientPhone: string;
    recipientAddress: string;
    shippedAt?: string;
    deliveredAt?: string;
  };
};

const STORE_ADDRESS = '2A Hàng Bài, Thành phố Hà Nội';

const orderData: OrderSeed[] = [
  {
    code: 'NOVA-SO-HN01-000001',
    customer: 'KH0001',
    warehouse: WH.HN_STORE,
    status: 'COMPLETED',
    createdBy: 'NRHN1',
    createdAt: '2026-12-02',
    time: '10:15',
    items: [
      { sku: SKU.IP17PRO_256, quantity: 1 },
      { sku: SKU.CHARGER_45W, quantity: 1 },
    ],
    payments: [
      {
        method: 'CARD',
        status: 'COMPLETED',
        referenceCode: 'POS-20261202-0001',
      },
    ],
    shipment: {
      method: 'PICKUP',
      status: 'DELIVERED',
      recipientName: 'Nguyễn Minh Khoa',
      recipientPhone: '0987000001',
      recipientAddress: STORE_ADDRESS,
      shippedAt: '2026-12-02',
      deliveredAt: '2026-12-02',
    },
  },
  {
    code: 'NOVA-SO-HN01-000002',
    customer: 'KH0002',
    warehouse: WH.HN_STORE,
    status: 'COMPLETED',
    createdBy: 'NRHN4',
    createdAt: '2026-12-05',
    time: '14:30',
    promotion: 'NOEL2026',
    items: [{ sku: SKU.S26U_256, quantity: 2 }],
    payments: [
      {
        method: 'BANK_TRANSFER',
        status: 'COMPLETED',
        referenceCode: 'FT26339123456',
      },
    ],
    shipment: {
      method: 'DELIVERY',
      status: 'DELIVERED',
      recipientName: 'Trần Thị Lan',
      recipientPhone: '0987000002',
      recipientAddress: '102 Kim Mã, Ba Đình, Hà Nội',
      shippedAt: '2026-12-05',
      deliveredAt: '2026-12-06',
    },
  },
  {
    code: 'NOVA-SO-HN01-000003',
    customer: 'KH0000',
    warehouse: WH.HN_STORE,
    status: 'COMPLETED',
    createdBy: 'NRHN1',
    createdAt: '2026-12-10',
    time: '19:45',
    note: 'Khách thanh toán 2 hình thức',
    items: [{ sku: SKU.IP17PRO_512, quantity: 1 }],
    payments: [
      { method: 'CASH', status: 'COMPLETED', amount: 10000000 },
      {
        method: 'CARD',
        status: 'COMPLETED',
        amount: 20000000,
        referenceCode: 'POS-20261210-0007',
      },
    ],
    shipment: {
      method: 'PICKUP',
      status: 'DELIVERED',
      recipientName: 'Khách lẻ',
      recipientPhone: '0000000000',
      recipientAddress: STORE_ADDRESS,
      shippedAt: '2026-12-10',
      deliveredAt: '2026-12-10',
    },
  },
  {
    code: 'NOVA-SO-HCM01-000001',
    customer: 'KH0003',
    warehouse: WH.HCM_MAIN,
    status: 'PROCESSING',
    createdBy: 'NRHCM2',
    createdAt: '2026-12-11',
    time: '09:20',
    promotion: 'NEWCUST200K',
    items: [
      { sku: SKU.XM15_256, quantity: 1 },
      { sku: SKU.AIRPODS_PRO3, quantity: 1 },
    ],
    payments: [
      {
        method: 'E_WALLET',
        status: 'COMPLETED',
        referenceCode: 'MOMO-8812345',
      },
    ],
    shipment: {
      method: 'DELIVERY',
      status: 'SHIPPED',
      recipientName: 'Lê Quốc Bảo',
      recipientPhone: '0987000003',
      recipientAddress: '18 Võ Văn Tần, Quận 3, TP. Hồ Chí Minh',
      shippedAt: '2026-12-12',
    },
  },
  {
    code: 'NOVA-SO-HN01-000004',
    customer: 'KH0004',
    warehouse: WH.HN_STORE,
    status: 'CONFIRMED',
    createdBy: 'NRHN7',
    createdAt: '2026-12-14',
    time: '16:00',
    note: 'Khách hẹn qua lấy chiều 16/12',
    items: [{ sku: SKU.IPADPRO_256, quantity: 1 }],
    payments: [{ method: 'CASH', status: 'PENDING' }],
    shipment: {
      method: 'PICKUP',
      status: 'PENDING',
      recipientName: 'Phạm Hoài Thu',
      recipientPhone: '0987000004',
      recipientAddress: STORE_ADDRESS,
    },
  },
  {
    code: 'NOVA-SO-HCM01-000002',
    customer: 'KH0005',
    warehouse: WH.HCM_MAIN,
    status: 'CANCELLED',
    createdBy: 'NRHCM2',
    createdAt: '2026-12-08',
    time: '11:10',
    note: 'Khách đổi ý, hủy đơn',
    items: [{ sku: SKU.S26U_256, quantity: 1 }],
    payments: [{ method: 'E_WALLET', status: 'CANCELLED' }],
  },
  {
    code: 'NOVA-SO-HN01-000005',
    customer: 'KH0006',
    warehouse: WH.HN_STORE,
    status: 'DRAFT',
    createdBy: 'NRHN4',
    createdAt: '2026-12-15',
    time: '09:00',
    note: 'Báo giá cho khách doanh nghiệp',
    items: [
      { sku: SKU.CHARGER_45W, quantity: 10 },
      { sku: SKU.TAB_S10_128, quantity: 2 },
    ],
  },
];

/** Trạng thái đơn làm trừ tồn kho thực tế / giữ hàng. */
const deductsStock = (o: OrderSeed) =>
  o.status === 'COMPLETED' ||
  (o.status === 'PROCESSING' && o.shipment?.status === 'SHIPPED');
const reservesStock = (o: OrderSeed) => o.status === 'CONFIRMED';

export async function seedSales(prisma: PrismaClient) {
  const organization = await getOrganization(prisma);
  const organizationId = organization.id;

  for (const c of customerData) {
    await prisma.customer.upsert({
      where: { organizationId_code: { organizationId, code: c.code } },
      update: {},
      create: { ...c, organizationId },
    });
  }
  const customer = (code: string) =>
    prisma.customer.findUniqueOrThrow({
      where: { organizationId_code: { organizationId, code } },
    });

  for (const p of promotionData) {
    const promotion = await prisma.promotion.upsert({
      where: { code: p.code },
      update: {},
      create: {
        code: p.code,
        name: p.name,
        description: p.description,
        type: p.type,
        value: p.value,
        usageLimit: p.usageLimit,
        startAt: vnTime(p.startAt),
        endAt: p.endAt ? vnTime(p.endAt, '23:59') : null,
        status: p.status,
      },
    });
    for (const sku of p.variants ?? []) {
      const variant = await getVariant(prisma, sku);
      await prisma.promotionVariant.upsert({
        where: {
          promotionId_variantId: {
            promotionId: promotion.id,
            variantId: variant.id,
          },
        },
        update: {},
        create: { promotionId: promotion.id, variantId: variant.id },
      });
    }
    for (const code of p.customers ?? []) {
      const c = await customer(code);
      await prisma.promotionCustomer.upsert({
        where: {
          promotionId_customerId: {
            promotionId: promotion.id,
            customerId: c.id,
          },
        },
        update: {},
        create: { promotionId: promotion.id, customerId: c.id },
      });
    }
    const hasConditions = await prisma.promotionCondition.findFirst({
      where: { promotionId: promotion.id },
    });
    if (!hasConditions && p.conditions?.length) {
      await prisma.promotionCondition.createMany({
        data: p.conditions.map((cond) => ({
          promotionId: promotion.id,
          type: cond.type,
          value: cond.value,
        })),
      });
    }
  }

  if (
    await prisma.salesOrder.findUnique({ where: { code: orderData[0].code } })
  ) {
    console.log('Seed Sales: orders already exist, skipped');
    return;
  }

  await prisma.$transaction(
    async (tx) => {
      for (const o of orderData) {
        const warehouse = await getWarehouse(tx, o.warehouse);
        const employee = await getEmployee(tx, o.createdBy);
        const c = await customer(o.customer);
        const createdAt = vnTime(o.createdAt, o.time);
        const promotion = o.promotion
          ? await tx.promotion.findUniqueOrThrow({
              where: { code: o.promotion },
              include: { promotionVariants: true },
            })
          : null;

        // Tính tiền từng dòng; khuyến mãi theo biến thể giảm trên dòng,
        // khuyến mãi không gắn biến thể giảm trên cả đơn.
        const lines = await Promise.all(
          o.items.map(async (i) => {
            const variant = await getVariant(tx, i.sku);
            const gross = PRICE[i.sku].selling * i.quantity;
            const applies = promotion?.promotionVariants.some(
              (pv) => pv.variantId === variant.id,
            );
            const discount =
              applies && promotion?.type === 'PERCENTAGE'
                ? Math.round((gross * Number(promotion.value)) / 100)
                : 0;
            return { ...i, variant, gross, discount };
          }),
        );
        const subTotal = lines.reduce((sum, l) => sum + l.gross, 0);
        const lineDiscount = lines.reduce((sum, l) => sum + l.discount, 0);
        const orderDiscount =
          promotion &&
          promotion.promotionVariants.length === 0 &&
          promotion.type === 'FIXED_AMOUNT'
            ? Number(promotion.value)
            : 0;
        const discountAmount = lineDiscount + orderDiscount;
        const totalAmount = subTotal - discountAmount;

        const order = await tx.salesOrder.create({
          data: {
            code: o.code,
            customerId: c.id,
            warehouseId: warehouse.id,
            status: o.status,
            subTotal,
            discountAmount,
            taxAmount: 0,
            totalAmount,
            createdBy: employee.id,
            note: o.note,
            createdAt,
          },
        });

        const orderItems: { id: string; quantity: number }[] = [];
        for (const l of lines) {
          orderItems.push(
            await tx.salesOrderItem.create({
              data: {
                salesOrderId: order.id,
                variantId: l.variant.id,
                quantity: l.quantity,
                unitPrice: PRICE[l.sku].selling,
                unitCost: PRICE[l.sku].cost,
                discountAmount: l.discount,
                taxAmount: 0,
                totalAmount: l.gross - l.discount,
                createdAt,
              },
            }),
          );

          if (deductsStock(o) && employee.user) {
            await applyStockMovement(tx, {
              warehouseId: warehouse.id,
              variantId: l.variant.id,
              quantity: -l.quantity,
              type: 'SALE',
              referenceType: 'SALES_ORDER',
              referenceId: order.id,
              note: `Xuất bán ${o.code}`,
              createdBy: employee.user.id,
              createdAt: o.shipment?.shippedAt
                ? vnTime(o.shipment.shippedAt, o.time)
                : createdAt,
            });
          }
          if (reservesStock(o)) {
            await tx.stock.update({
              where: {
                warehouseId_variantId: {
                  warehouseId: warehouse.id,
                  variantId: l.variant.id,
                },
              },
              data: { reservedQuantity: { increment: l.quantity } },
            });
          }
        }

        if (promotion && discountAmount > 0) {
          await tx.promotionUsage.create({
            data: {
              promotionId: promotion.id,
              salesOrderId: order.id,
              discountAmount,
              usedAt: createdAt,
            },
          });
          await tx.promotion.update({
            where: { id: promotion.id },
            data: { usageCount: { increment: 1 } },
          });
        }

        for (const p of o.payments ?? []) {
          await tx.payment.create({
            data: {
              salesOrderId: order.id,
              amount: p.amount ?? totalAmount,
              method: p.method,
              status: p.status,
              paidAt: p.status === 'COMPLETED' ? createdAt : null,
              createdBy: employee.id,
              referenceCode: p.referenceCode,
              createdAt,
            },
          });
        }

        if (o.shipment) {
          const s = o.shipment;
          await tx.salesOrderShipment.create({
            data: {
              salesOrderId: order.id,
              warehouseId: warehouse.id,
              method: s.method,
              status: s.status,
              recipientName: s.recipientName,
              recipientPhone: s.recipientPhone,
              recipientAddress: s.recipientAddress,
              shippedAt: s.shippedAt ? vnTime(s.shippedAt, '17:00') : null,
              deliveredAt: s.deliveredAt
                ? vnTime(s.deliveredAt, '18:00')
                : null,
              createdAt,
              salesOrderShipmentItems: {
                create: orderItems.map((item) => ({
                  salesOrderItemId: item.id,
                  quantity: item.quantity,
                })),
              },
            },
          });
        }
      }

      // Sales returns + refunds
      const trang = await getEmployee(tx, 'NRHN4');
      const hnStore = await getWarehouse(tx, WH.HN_STORE);
      const so2 = await tx.salesOrder.findUniqueOrThrow({
        where: { code: 'NOVA-SO-HN01-000002' },
        include: { salesOrderItems: true },
      });
      const so2Item = so2.salesOrderItems[0];
      const netUnitPrice = Number(so2Item.totalAmount) / so2Item.quantity;
      const return1 = await tx.salesReturn.create({
        data: {
          code: 'NOVA-SR-HN01-000001',
          salesOrderId: so2.id,
          warehouseId: hnStore.id,
          customerId: so2.customerId,
          status: 'COMPLETED',
          returnedAt: vnTime('2026-12-08', '10:00'),
          returnedBy: trang.id,
          reason: 'Máy lỗi loa ngoài trong 7 ngày đầu',
          salesReturnItems: {
            create: [
              {
                salesOrderItemId: so2Item.id,
                quantity: 1,
                unitPrice: netUnitPrice,
                unitCost: so2Item.unitCost,
                note: 'Đơn giá sau khuyến mãi',
                createdAt: vnTime('2026-12-08', '10:00'),
              },
            ],
          },
        },
      });
      await applyStockMovement(tx, {
        warehouseId: hnStore.id,
        variantId: so2Item.variantId,
        quantity: 1,
        type: 'RETURN_IN',
        referenceType: 'SALES_RETURN',
        referenceId: return1.id,
        note: 'Khách trả hàng lỗi',
        createdBy: trang.user!.id,
        createdAt: vnTime('2026-12-08', '10:00'),
      });
      await tx.refund.create({
        data: {
          salesReturnId: return1.id,
          amount: netUnitPrice,
          method: 'BANK_TRANSFER',
          status: 'COMPLETED',
          refundedAt: vnTime('2026-12-08', '15:00'),
          processedBy: trang.id,
          referenceCode: 'FT26342987654',
          createdAt: vnTime('2026-12-08', '10:30'),
        },
      });

      const so1 = await tx.salesOrder.findUniqueOrThrow({
        where: { code: 'NOVA-SO-HN01-000001' },
        include: { salesOrderItems: { include: { variant: true } } },
      });
      const chargerItem = so1.salesOrderItems.find(
        (i) => i.variant.sku === SKU.CHARGER_45W,
      )!;
      await tx.salesReturn.create({
        data: {
          code: 'NOVA-SR-HN01-000002',
          salesOrderId: so1.id,
          warehouseId: hnStore.id,
          customerId: so1.customerId,
          status: 'PENDING',
          reason: 'Sạc không vào điện',
          note: 'Chờ kiểm tra kỹ thuật',
          salesReturnItems: {
            create: [
              {
                salesOrderItemId: chargerItem.id,
                quantity: 1,
                unitPrice: chargerItem.unitPrice,
                unitCost: chargerItem.unitCost,
              },
            ],
          },
        },
      });
    },
    { timeout: 60000 },
  );

  console.log(
    `Seed Sales: ${customerData.length} customers, ${promotionData.length} promotions, ${orderData.length} orders`,
  );
}

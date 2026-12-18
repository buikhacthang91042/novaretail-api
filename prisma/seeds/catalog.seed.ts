import { PrismaClient } from '@prisma/client';
import { getEmployee, getOrganization, vnTime } from './helpers';

/** SKU dùng chung cho các seed kho / bán hàng. */
export const SKU = {
  IP17PRO_256: '0123456789',
  IP17PRO_512: '0123456754',
  IPADPRO_256: '0323456789',
  S26U_256: '013223456789',
  S26U_512: '3132131231223',
  XM15_256: 'XM15-256-BLK',
  XM15_512: 'XM15-512-WHT',
  AIRPODS_PRO3: 'APP3-WHT',
  CHARGER_45W: 'SS-CHG45W-BLK',
  TAB_S10_128: 'TABS10-128-GRY',
} as const;

/** Giá niêm yết (khớp với product.seed / dữ liệu bên dưới). */
export const PRICE: Record<string, { cost: number; selling: number }> = {
  [SKU.IP17PRO_256]: { cost: 15000000, selling: 20000000 },
  [SKU.IP17PRO_512]: { cost: 20000000, selling: 30000000 },
  [SKU.IPADPRO_256]: { cost: 7000000, selling: 10000000 },
  [SKU.S26U_256]: { cost: 17000000, selling: 20000000 },
  [SKU.S26U_512]: { cost: 30000000, selling: 35000000 },
  [SKU.XM15_256]: { cost: 15500000, selling: 18990000 },
  [SKU.XM15_512]: { cost: 17500000, selling: 21490000 },
  [SKU.AIRPODS_PRO3]: { cost: 5200000, selling: 6490000 },
  [SKU.CHARGER_45W]: { cost: 450000, selling: 690000 },
  [SKU.TAB_S10_128]: { cost: 13000000, selling: 16490000 },
};

const brandData = [
  {
    code: 'xiaomi',
    name: 'Xiaomi',
    description: 'Điện thoại và thiết bị thông minh',
  },
];

// Danh mục cha phải đứng trước danh mục con.
const categoryData = [
  {
    code: 'ACCESSORY',
    name: 'Phụ kiện',
    description: 'Phụ kiện điện thoại, máy tính bảng',
  },
  {
    code: 'CHARGER',
    name: 'Sạc & cáp',
    description: 'Củ sạc, cáp sạc',
    parentCode: 'ACCESSORY',
  },
  {
    code: 'AUDIO',
    name: 'Tai nghe',
    description: 'Tai nghe có dây và không dây',
    parentCode: 'ACCESSORY',
  },
];

const productData = [
  {
    code: 'XIAOMI15',
    name: 'Xiaomi 15',
    description: 'Flagship Xiaomi 2026',
    categoryCode: 'PHONE',
    brandCode: 'xiaomi',
  },
  {
    code: 'AIRPODSPRO3',
    name: 'AirPods Pro 3',
    description: 'Tai nghe chống ồn chủ động',
    categoryCode: 'AUDIO',
    brandCode: 'apple',
  },
  {
    code: 'SSCHG45W',
    name: 'Sạc nhanh Samsung 45W',
    description: 'Củ sạc USB-C 45W',
    categoryCode: 'CHARGER',
    brandCode: 'samsung',
  },
  {
    code: 'TABS10',
    name: 'Galaxy Tab S10',
    description: 'Máy tính bảng Samsung',
    categoryCode: 'TABLET',
    brandCode: 'samsung',
  },
];

const variantData = [
  {
    productCode: 'XIAOMI15',
    sku: SKU.XM15_256,
    name: 'Xiaomi 15 - 256GB Đen',
    barcode: '6941812700011',
  },
  {
    productCode: 'XIAOMI15',
    sku: SKU.XM15_512,
    name: 'Xiaomi 15 - 512GB Trắng',
    barcode: '6941812700028',
  },
  {
    productCode: 'AIRPODSPRO3',
    sku: SKU.AIRPODS_PRO3,
    name: 'AirPods Pro 3 - Trắng',
    barcode: '0195950000013',
  },
  {
    productCode: 'SSCHG45W',
    sku: SKU.CHARGER_45W,
    name: 'Sạc Samsung 45W - Đen',
    barcode: '8806094000045',
  },
  {
    productCode: 'TABS10',
    sku: SKU.TAB_S10_128,
    name: 'Galaxy Tab S10 - 128GB Xám',
    barcode: '8806095000128',
  },
];

/** Giá trị thuộc tính cho từng biến thể (COLOR / STORAGE / WEIGHT). */
const variantAttributeData: Record<string, Record<string, string>> = {
  [SKU.IP17PRO_256]: { COLOR: 'Titan Xanh', STORAGE: '256GB', WEIGHT: '204' },
  [SKU.IP17PRO_512]: { COLOR: 'Titan Cam', STORAGE: '512GB', WEIGHT: '204' },
  [SKU.IPADPRO_256]: { COLOR: 'Bạc', STORAGE: '256GB', WEIGHT: '444' },
  [SKU.S26U_256]: { COLOR: 'Đen', STORAGE: '256GB', WEIGHT: '218' },
  [SKU.S26U_512]: { COLOR: 'Xám Titan', STORAGE: '512GB', WEIGHT: '218' },
  [SKU.XM15_256]: { COLOR: 'Đen', STORAGE: '256GB', WEIGHT: '191' },
  [SKU.XM15_512]: { COLOR: 'Trắng', STORAGE: '512GB', WEIGHT: '191' },
  [SKU.AIRPODS_PRO3]: { COLOR: 'Trắng', WEIGHT: '51' },
  [SKU.CHARGER_45W]: { COLOR: 'Đen', WEIGHT: '80' },
  [SKU.TAB_S10_128]: { COLOR: 'Xám', STORAGE: '128GB', WEIGHT: '498' },
};

const imageData = [
  {
    productCode: 'XIAOMI15',
    fileName: 'xiaomi15.png',
    filePath: 'https://placehold.co/800x800?text=Xiaomi+15',
  },
  {
    productCode: 'AIRPODSPRO3',
    fileName: 'airpods-pro-3.png',
    filePath: 'https://placehold.co/800x800?text=AirPods+Pro+3',
  },
  {
    productCode: 'SSCHG45W',
    fileName: 'samsung-45w.png',
    filePath: 'https://placehold.co/800x800?text=Samsung+45W',
  },
  {
    productCode: 'TABS10',
    fileName: 'galaxy-tab-s10.png',
    filePath: 'https://placehold.co/800x800?text=Galaxy+Tab+S10',
  },
];

export async function seedCatalog(prisma: PrismaClient) {
  const organization = await getOrganization(prisma);
  const organizationId = organization.id;

  for (const b of brandData) {
    await prisma.brand.upsert({
      where: { code_organizationId: { code: b.code, organizationId } },
      update: {},
      create: { ...b, organizationId },
    });
  }

  for (const c of categoryData) {
    const parent = c.parentCode
      ? await prisma.category.findUniqueOrThrow({
          where: {
            organizationId_code: { organizationId, code: c.parentCode },
          },
        })
      : null;
    await prisma.category.upsert({
      where: { organizationId_code: { organizationId, code: c.code } },
      update: {},
      create: {
        code: c.code,
        name: c.name,
        description: c.description,
        parentId: parent?.id,
        organizationId,
      },
    });
  }

  for (const p of productData) {
    const brand = await prisma.brand.findUniqueOrThrow({
      where: { code_organizationId: { code: p.brandCode, organizationId } },
    });
    const category = await prisma.category.findUniqueOrThrow({
      where: { organizationId_code: { organizationId, code: p.categoryCode } },
    });
    await prisma.product.upsert({
      where: { organizationId_code: { organizationId, code: p.code } },
      update: {},
      create: {
        code: p.code,
        name: p.name,
        description: p.description,
        brandId: brand.id,
        categoryId: category.id,
        organizationId,
      },
    });
  }

  const productId = async (code: string) =>
    (
      await prisma.product.findUniqueOrThrow({
        where: { organizationId_code: { organizationId, code } },
      })
    ).id;

  for (const v of variantData) {
    await prisma.productVariant.upsert({
      where: { sku: v.sku },
      update: {},
      create: {
        productId: await productId(v.productCode),
        sku: v.sku,
        name: v.name,
        barcode: v.barcode,
        costPrice: PRICE[v.sku].cost,
        sellingPrice: PRICE[v.sku].selling,
      },
    });
  }

  const attributes = await prisma.productAttribute.findMany({
    where: { organizationId },
  });
  for (const [sku, values] of Object.entries(variantAttributeData)) {
    const variant = await prisma.productVariant.findUnique({ where: { sku } });
    if (!variant) continue;
    for (const [attributeCode, value] of Object.entries(values)) {
      const attribute = attributes.find((a) => a.code === attributeCode);
      if (!attribute) continue;
      await prisma.productVariantAttribute.upsert({
        where: {
          variantId_attributeId: {
            variantId: variant.id,
            attributeId: attribute.id,
          },
        },
        update: {},
        create: { variantId: variant.id, attributeId: attribute.id, value },
      });
    }
  }

  for (const image of imageData) {
    const id = await productId(image.productCode);
    const existing = await prisma.productImage.findFirst({
      where: { productId: id, fileName: image.fileName, deletedAt: null },
    });
    if (!existing) {
      await prisma.productImage.create({
        data: {
          productId: id,
          fileName: image.fileName,
          filePath: image.filePath,
          isPrimary: true,
          altText: image.fileName,
        },
      });
    }
  }

  // Lịch sử giá: mỗi biến thể có 1 bản ghi giá hiện hành; iPhone 17 Pro 256GB có thêm giá cũ.
  const admin = await getEmployee(prisma, 'NRHN1');
  for (const sku of Object.values(SKU)) {
    const variant = await prisma.productVariant.findUnique({ where: { sku } });
    if (!variant) continue;
    const exists = await prisma.priceHistory.findFirst({
      where: { variantId: variant.id },
    });
    if (exists) continue;
    if (sku === SKU.IP17PRO_256) {
      await prisma.priceHistory.create({
        data: {
          variantId: variant.id,
          costPrice: 16000000,
          sellingPrice: 22990000,
          effectiveFrom: vnTime('2026-09-20'),
          effectiveTo: vnTime('2026-10-31', '23:59'),
          createdBy: admin.id,
        },
      });
    }
    await prisma.priceHistory.create({
      data: {
        variantId: variant.id,
        costPrice: PRICE[sku].cost,
        sellingPrice: PRICE[sku].selling,
        effectiveFrom:
          sku === SKU.IP17PRO_256 ? vnTime('2026-11-01') : vnTime('2026-09-20'),
        createdBy: admin.id,
      },
    });
  }

  console.log(
    `Seed Catalog: ${productData.length} products, ${variantData.length} variants`,
  );
}

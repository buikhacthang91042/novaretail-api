import {
  EmployeeStatus,
  EmploymentType,
  PrismaClient,
  UserStatus,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';
import {
  day,
  getOrganization,
  getUserByUsername,
  SEED_PASSWORD,
} from './helpers';

const branchData = [
  {
    code: 'HCM01',
    name: 'Nova Retail Hồ Chí Minh',
    address: '135 Nam Kỳ Khởi Nghĩa, Phường Bến Thành, TP. Hồ Chí Minh',
    phone: '02838220001',
    email: 'hcm01@novaretail.local',
    latitude: 10.776,
    longitude: 106.6958,
    openTime: '08:00',
    closeTime: '22:00',
  },
];

const departmentData = [
  { branchCode: 'HN01', code: 'MGMT', name: 'Ban quản lý' },
  { branchCode: 'HN01', code: 'WH', name: 'Kho vận' },
  { branchCode: 'HN01', code: 'HR', name: 'Nhân sự' },
  { branchCode: 'HCM01', code: 'MGMT', name: 'Ban quản lý' },
  { branchCode: 'HCM01', code: 'SALE', name: 'Kinh doanh' },
  { branchCode: 'HCM01', code: 'WH', name: 'Kho vận' },
];

const positionData = [
  {
    branchCode: 'HN01',
    dept: 'MGMT',
    code: 'BRANCH_MANAGER',
    name: 'Quản lý chi nhánh',
    level: 5,
  },
  {
    branchCode: 'HN01',
    dept: 'SALE',
    code: 'SALE_LEAD',
    name: 'Trưởng nhóm kinh doanh',
    level: 3,
  },
  {
    branchCode: 'HN01',
    dept: 'WH',
    code: 'WH_MANAGER',
    name: 'Quản lý kho',
    level: 4,
  },
  {
    branchCode: 'HN01',
    dept: 'WH',
    code: 'WH_STAFF',
    name: 'Nhân viên kho',
    level: 1,
  },
  {
    branchCode: 'HN01',
    dept: 'HR',
    code: 'HR_STAFF',
    name: 'Chuyên viên nhân sự',
    level: 2,
  },
  {
    branchCode: 'HCM01',
    dept: 'MGMT',
    code: 'BRANCH_MANAGER',
    name: 'Quản lý chi nhánh',
    level: 5,
  },
  {
    branchCode: 'HCM01',
    dept: 'SALE',
    code: 'SALE_STAFF',
    name: 'Nhân viên kinh doanh',
    level: 1,
  },
  {
    branchCode: 'HCM01',
    dept: 'WH',
    code: 'WH_STAFF',
    name: 'Nhân viên kho',
    level: 1,
  },
];

type EmployeeSeed = {
  branchCode: string;
  dept: string;
  position: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  hireDate: string;
  employmentType: EmploymentType;
  status?: EmployeeStatus;
  managerCode?: string;
  user?: { username: string; status: UserStatus; role: string };
};

// Thứ tự quan trọng: quản lý phải đứng trước nhân viên cấp dưới.
export const employeeData: EmployeeSeed[] = [
  {
    branchCode: 'HN01',
    dept: 'MGMT',
    position: 'BRANCH_MANAGER',
    employeeCode: 'NRHN2',
    firstName: 'Hương',
    lastName: 'Nguyễn Thị',
    email: 'huong.nguyen@novaretail.local',
    phone: '0912000002',
    dateOfBirth: '1988-04-12',
    hireDate: '2024-03-01',
    employmentType: 'FULL_TIME',
    user: { username: 'huong.nguyen', status: 'ACTIVE', role: 'MANAGER' },
  },
  {
    branchCode: 'HN01',
    dept: 'WH',
    position: 'WH_MANAGER',
    employeeCode: 'NRHN3',
    firstName: 'Đức',
    lastName: 'Trần Minh',
    email: 'duc.tran@novaretail.local',
    phone: '0912000003',
    dateOfBirth: '1990-09-23',
    hireDate: '2024-05-15',
    employmentType: 'FULL_TIME',
    managerCode: 'NRHN2',
    user: { username: 'duc.tran', status: 'ACTIVE', role: 'WAREHOUSE_STAFF' },
  },
  {
    branchCode: 'HN01',
    dept: 'SALE',
    position: 'SALE_LEAD',
    employeeCode: 'NRHN4',
    firstName: 'Trang',
    lastName: 'Phạm Thu',
    email: 'trang.pham@novaretail.local',
    phone: '0912000004',
    dateOfBirth: '1994-01-30',
    hireDate: '2024-08-01',
    employmentType: 'FULL_TIME',
    managerCode: 'NRHN2',
    user: { username: 'trang.pham', status: 'ACTIVE', role: 'SALES_STAFF' },
  },
  {
    branchCode: 'HN01',
    dept: 'WH',
    position: 'WH_STAFF',
    employeeCode: 'NRHN5',
    firstName: 'Huy',
    lastName: 'Đỗ Quang',
    email: 'huy.do@novaretail.local',
    phone: '0912000005',
    dateOfBirth: '1998-06-05',
    hireDate: '2025-02-10',
    employmentType: 'FULL_TIME',
    managerCode: 'NRHN3',
    user: { username: 'huy.do', status: 'ACTIVE', role: 'WAREHOUSE_STAFF' },
  },
  {
    branchCode: 'HN01',
    dept: 'HR',
    position: 'HR_STAFF',
    employeeCode: 'NRHN6',
    firstName: 'Anh',
    lastName: 'Vũ Ngọc',
    email: 'anh.vu@novaretail.local',
    phone: '0912000006',
    dateOfBirth: '1996-11-18',
    hireDate: '2025-04-01',
    employmentType: 'FULL_TIME',
    managerCode: 'NRHN2',
    user: { username: 'anh.vu', status: 'ACTIVE', role: 'SALES_STAFF' },
  },
  {
    branchCode: 'HN01',
    dept: 'SALE',
    position: 'SALE_STAFF',
    employeeCode: 'NRHN7',
    firstName: 'Bảo',
    lastName: 'Bùi Gia',
    email: 'bao.bui@novaretail.local',
    phone: '0912000007',
    dateOfBirth: '2002-02-14',
    hireDate: '2026-11-02',
    employmentType: 'PROBATION',
    managerCode: 'NRHN4',
    user: {
      username: 'bao.bui',
      status: 'PENDING_ACTIVATION',
      role: 'SALES_STAFF',
    },
  },
  {
    branchCode: 'HCM01',
    dept: 'MGMT',
    position: 'BRANCH_MANAGER',
    employeeCode: 'NRHCM1',
    firstName: 'Phúc',
    lastName: 'Lâm Hoàng',
    email: 'phuc.lam@novaretail.local',
    phone: '0903000001',
    dateOfBirth: '1987-07-07',
    hireDate: '2025-06-01',
    employmentType: 'FULL_TIME',
    user: { username: 'phuc.lam', status: 'ACTIVE', role: 'MANAGER' },
  },
  {
    branchCode: 'HCM01',
    dept: 'SALE',
    position: 'SALE_STAFF',
    employeeCode: 'NRHCM2',
    firstName: 'Tâm',
    lastName: 'Ngô Thanh',
    email: 'tam.ngo@novaretail.local',
    phone: '0903000002',
    dateOfBirth: '1999-03-21',
    hireDate: '2025-07-01',
    employmentType: 'FULL_TIME',
    managerCode: 'NRHCM1',
    user: { username: 'tam.ngo', status: 'ACTIVE', role: 'SALES_STAFF' },
  },
  {
    branchCode: 'HCM01',
    dept: 'WH',
    position: 'WH_STAFF',
    employeeCode: 'NRHCM3',
    firstName: 'Ngân',
    lastName: 'Huỳnh Kim',
    email: 'ngan.huynh@novaretail.local',
    phone: '0903000003',
    dateOfBirth: '2001-12-01',
    hireDate: '2025-09-15',
    employmentType: 'PART_TIME',
    managerCode: 'NRHCM1',
    user: { username: 'ngan.huynh', status: 'LOCKED', role: 'WAREHOUSE_STAFF' },
  },
];

const roleData = [
  {
    code: 'MANAGER',
    name: 'Quản lý chi nhánh',
    description: 'Xem và quản lý dữ liệu của chi nhánh',
    permissions: 'ALL',
  },
  {
    code: 'WAREHOUSE_STAFF',
    name: 'Nhân viên kho',
    description: 'Xem sản phẩm, kho và tồn kho',
    permissions: [
      'product.read',
      'productVariant.read',
      'warehouse.read',
      'stock.read',
    ],
  },
  {
    code: 'SALES_STAFF',
    name: 'Nhân viên bán hàng',
    description: 'Xem sản phẩm, thương hiệu, danh mục và tồn kho',
    permissions: [
      'product.read',
      'productVariant.read',
      'brand.read',
      'category.read',
      'stock.read',
    ],
  },
] as const;

export async function seedOrganization(prisma: PrismaClient) {
  const organization = await getOrganization(prisma);
  const admin = await getUserByUsername(prisma, 'thanh.le');

  // Branches
  for (const b of branchData) {
    await prisma.branch.upsert({
      where: {
        organizationId_code: { organizationId: organization.id, code: b.code },
      },
      update: {},
      create: { ...b, organizationId: organization.id },
    });
  }
  const branches = await prisma.branch.findMany({
    where: { organizationId: organization.id },
  });
  const branchId = (code: string) => {
    const branch = branches.find((b) => b.code === code);
    if (!branch) throw new Error(`Branch ${code} not found`);
    return branch.id;
  };

  // Departments
  for (const d of departmentData) {
    await prisma.department.upsert({
      where: {
        branchId_code: { branchId: branchId(d.branchCode), code: d.code },
      },
      update: {},
      create: { branchId: branchId(d.branchCode), code: d.code, name: d.name },
    });
  }
  const departmentId = async (branchCode: string, code: string) =>
    (
      await prisma.department.findUniqueOrThrow({
        where: { branchId_code: { branchId: branchId(branchCode), code } },
      })
    ).id;

  // Positions
  for (const p of positionData) {
    const deptId = await departmentId(p.branchCode, p.dept);
    await prisma.position.upsert({
      where: { departmentId_code: { departmentId: deptId, code: p.code } },
      update: {},
      create: {
        departmentId: deptId,
        code: p.code,
        name: p.name,
        level: p.level,
      },
    });
  }

  // Roles
  const allPermissions = await prisma.permission.findMany({
    where: { deletedAt: null },
  });
  for (const r of roleData) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: {},
      create: { code: r.code, name: r.name, description: r.description },
    });
    const permissions =
      r.permissions === 'ALL'
        ? allPermissions
        : allPermissions.filter((p) =>
            (r.permissions as readonly string[]).includes(p.code),
          );
    for (const permission of permissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: permission.id },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
          assignedBy: admin.id,
        },
      });
    }
  }

  // Employees + users
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);
  for (const e of employeeData) {
    const deptId = await departmentId(e.branchCode, e.dept);
    const position = await prisma.position.findUniqueOrThrow({
      where: { departmentId_code: { departmentId: deptId, code: e.position } },
    });
    const manager = e.managerCode
      ? await prisma.employee.findFirstOrThrow({
          where: { employeeCode: e.managerCode },
        })
      : null;

    const employee = await prisma.employee.upsert({
      where: {
        branchId_employeeCode: {
          branchId: branchId(e.branchCode),
          employeeCode: e.employeeCode,
        },
      },
      update: {},
      create: {
        branchId: branchId(e.branchCode),
        departmentId: deptId,
        positionId: position.id,
        managerId: manager?.id,
        employeeCode: e.employeeCode,
        firstName: e.firstName,
        lastName: e.lastName,
        fullName: `${e.lastName} ${e.firstName}`,
        email: e.email,
        phone: e.phone,
        dateOfBirth: day(e.dateOfBirth),
        hireDate: day(e.hireDate),
        employmentType: e.employmentType,
        status: e.status ?? 'ACTIVE',
      },
    });

    if (e.user) {
      const user = await prisma.user.upsert({
        where: { employeeId: employee.id },
        update: {},
        create: {
          employeeId: employee.id,
          username: e.user.username,
          email: e.email,
          passwordHash,
          status: e.user.status,
          lockedUntil:
            e.user.status === 'LOCKED'
              ? new Date('2026-12-31T00:00:00Z')
              : null,
          failedLoginCount: e.user.status === 'LOCKED' ? 5 : 0,
        },
      });
      const role = await prisma.role.findUniqueOrThrow({
        where: { code: e.user.role },
      });
      const existing = await prisma.userRole.findFirst({
        where: { userId: user.id, roleId: role.id, status: 'ACTIVE' },
      });
      if (!existing) {
        await prisma.userRole.create({
          data: { userId: user.id, roleId: role.id, assignedBy: admin.id },
        });
      }
    }
  }

  // Gắn quản lý trực tiếp cho nhân viên NRHN1 (do rbac.seed tạo)
  const trang = await prisma.employee.findFirstOrThrow({
    where: { employeeCode: 'NRHN4' },
  });
  await prisma.employee.updateMany({
    where: { employeeCode: 'NRHN1', managerId: null },
    data: {
      managerId: trang.id,
      email: 'thanh.le@novaretail.local',
      phone: '0912000001',
    },
  });

  console.log(
    `Seed Organization: ${branches.length} branches, ${employeeData.length + 1} employees`,
  );
}

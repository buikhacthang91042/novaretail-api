import {
  EmployeeContractStatus,
  EmployeeContractType,
  LeaveRequestStatus,
  PayrollItemSource,
  PayrollItemType,
  PayrollPeriodStatus,
  PrismaClient,
} from '@prisma/client';
import { day, getBranch, getEmployee, vnTime } from './helpers';

// ---------- Master data ----------

const shiftData = [
  {
    code: 'HC',
    name: 'Hành chính',
    startTime: '08:30',
    endTime: '17:30',
    breakMinutes: 60,
    lateGraceMinutes: 10,
    earlyLeaveGraceMinutes: 10,
  },
  {
    code: 'SANG',
    name: 'Ca sáng',
    startTime: '08:00',
    endTime: '15:00',
    breakMinutes: 30,
    lateGraceMinutes: 5,
    earlyLeaveGraceMinutes: 5,
  },
  {
    code: 'CHIEU',
    name: 'Ca chiều',
    startTime: '15:00',
    endTime: '22:00',
    breakMinutes: 30,
    lateGraceMinutes: 5,
    earlyLeaveGraceMinutes: 5,
  },
];

const leaveTypeData = [
  {
    code: 'ANNUAL',
    name: 'Nghỉ phép năm',
    defaultDays: 12,
    isPaid: true,
    allowCarryOver: true,
    maxCarryOverDays: 5,
    carryOverExpiryDay: 31,
    carryOverExpiryMonth: 3,
  },
  {
    code: 'SICK',
    name: 'Nghỉ ốm',
    description: 'Hưởng chế độ BHXH, công ty không trả lương',
    defaultDays: 30,
    isPaid: false,
  },
  { code: 'UNPAID', name: 'Nghỉ không lương', defaultDays: 0, isPaid: false },
  {
    code: 'MARRIAGE',
    name: 'Nghỉ kết hôn',
    defaultDays: 3,
    isPaid: true,
    allowHalfDay: false,
  },
];

// branchCode null = áp dụng toàn hệ thống
const holidayData = [
  {
    branchCode: null,
    code: 'TET_DL',
    name: 'Tết Dương lịch',
    fromDate: '2026-01-01',
    toDate: '2026-01-01',
    year: 2026,
  },
  {
    branchCode: null,
    code: 'TET_AL',
    name: 'Tết Nguyên đán Bính Ngọ',
    fromDate: '2026-02-14',
    toDate: '2026-02-22',
    year: 2026,
  },
  {
    branchCode: null,
    code: 'HUNG_VUONG',
    name: 'Giỗ Tổ Hùng Vương (nghỉ bù)',
    fromDate: '2026-04-26',
    toDate: '2026-04-27',
    year: 2026,
  },
  {
    branchCode: null,
    code: 'THONG_NHAT',
    name: 'Giải phóng miền Nam & Quốc tế Lao động',
    fromDate: '2026-04-30',
    toDate: '2026-05-01',
    year: 2026,
  },
  {
    branchCode: null,
    code: 'QUOC_KHANH',
    name: 'Quốc khánh',
    fromDate: '2026-09-01',
    toDate: '2026-09-02',
    year: 2026,
  },
  {
    branchCode: null,
    code: 'TET_DL',
    name: 'Tết Dương lịch',
    fromDate: '2027-01-01',
    toDate: '2027-01-01',
    year: 2027,
  },
  {
    branchCode: 'HCM01',
    code: 'THANH_LAP',
    name: 'Kỷ niệm thành lập chi nhánh HCM',
    fromDate: '2026-06-01',
    toDate: '2026-06-01',
    year: 2026,
  },
];

// ---------- Employee profile data ----------

const employeeShift: Record<string, string> = {
  NRHN1: 'SANG',
  NRHN2: 'HC',
  NRHN3: 'HC',
  NRHN4: 'HC',
  NRHN5: 'SANG',
  NRHN6: 'HC',
  NRHN7: 'CHIEU',
  NRHCM1: 'HC',
  NRHCM2: 'SANG',
  NRHCM3: 'CHIEU',
};

const branchManager: Record<string, string> = {
  HN01: 'NRHN2',
  HCM01: 'NRHCM1',
};

const salaryData: {
  code: string;
  baseSalary: number;
  effectiveFrom: string;
}[] = [
  { code: 'NRHN1', baseSalary: 12000000, effectiveFrom: '2025-01-15' },
  { code: 'NRHN2', baseSalary: 30000000, effectiveFrom: '2024-03-01' },
  { code: 'NRHN3', baseSalary: 20000000, effectiveFrom: '2024-05-15' },
  { code: 'NRHN4', baseSalary: 15000000, effectiveFrom: '2024-08-01' },
  { code: 'NRHN4', baseSalary: 17000000, effectiveFrom: '2026-10-01' },
  { code: 'NRHN5', baseSalary: 9000000, effectiveFrom: '2025-02-10' },
  { code: 'NRHN6', baseSalary: 13000000, effectiveFrom: '2025-04-01' },
  { code: 'NRHN7', baseSalary: 7000000, effectiveFrom: '2026-11-02' },
  { code: 'NRHCM1', baseSalary: 28000000, effectiveFrom: '2025-06-01' },
  { code: 'NRHCM2', baseSalary: 11000000, effectiveFrom: '2025-07-01' },
  { code: 'NRHCM3', baseSalary: 6000000, effectiveFrom: '2025-09-15' },
];

const payComponentData: {
  code: string;
  component: string;
  type: 'ALLOWANCE' | 'DEDUCTION';
  amount: number;
}[] = [
  ...[
    'NRHN1',
    'NRHN2',
    'NRHN3',
    'NRHN4',
    'NRHN5',
    'NRHN6',
    'NRHN7',
    'NRHCM1',
    'NRHCM2',
  ].map((code) => ({
    code,
    component: 'LUNCH',
    type: 'ALLOWANCE' as const,
    amount: 730000,
  })),
  ...['NRHN2', 'NRHN4', 'NRHCM1'].map((code) => ({
    code,
    component: 'PHONE',
    type: 'ALLOWANCE' as const,
    amount: 300000,
  })),
  ...['NRHN3', 'NRHN5', 'NRHCM3'].map((code) => ({
    code,
    component: 'TRANSPORT',
    type: 'ALLOWANCE' as const,
    amount: 500000,
  })),
  ...['NRHN2', 'NRHN3', 'NRHCM1'].map((code) => ({
    code,
    component: 'UNION_FEE',
    type: 'DEDUCTION' as const,
    amount: 50000,
  })),
];

const COMPONENT_NAME: Record<string, string> = {
  LUNCH: 'Phụ cấp ăn trưa',
  PHONE: 'Phụ cấp điện thoại',
  TRANSPORT: 'Phụ cấp đi lại',
  UNION_FEE: 'Đoàn phí công đoàn',
};

const profileData: Record<
  string,
  {
    bank: string;
    account: string;
    contact: [string, string, string];
    idNumber: string;
  }
> = {
  NRHN1: {
    bank: 'VCB',
    account: '0011004000001',
    contact: ['Lê Văn Hải', 'Bố', '0913100001'],
    idNumber: '001095000001',
  },
  NRHN2: {
    bank: 'TCB',
    account: '19030000000002',
    contact: ['Đinh Văn Nam', 'Chồng', '0913100002'],
    idNumber: '001188000002',
  },
  NRHN3: {
    bank: 'MB',
    account: '0800100000003',
    contact: ['Trần Thị Hoa', 'Vợ', '0913100003'],
    idNumber: '001090000003',
  },
  NRHN4: {
    bank: 'ACB',
    account: '20000000004',
    contact: ['Phạm Văn Toàn', 'Bố', '0913100004'],
    idNumber: '001194000004',
  },
  NRHN5: {
    bank: 'VCB',
    account: '0011004000005',
    contact: ['Nguyễn Thị Hằng', 'Mẹ', '0913100005'],
    idNumber: '001098000005',
  },
  NRHN6: {
    bank: 'BIDV',
    account: '12510000000006',
    contact: ['Vũ Đức Minh', 'Anh trai', '0913100006'],
    idNumber: '001196000006',
  },
  NRHN7: {
    bank: 'MB',
    account: '0800100000007',
    contact: ['Bùi Thị Mai', 'Mẹ', '0913100007'],
    idNumber: '001202000007',
  },
  NRHCM1: {
    bank: 'TCB',
    account: '19030000000011',
    contact: ['Lâm Thị Thảo', 'Vợ', '0903100001'],
    idNumber: '079087000011',
  },
  NRHCM2: {
    bank: 'ACB',
    account: '20000000012',
    contact: ['Ngô Văn Lực', 'Bố', '0903100002'],
    idNumber: '079099000012',
  },
  NRHCM3: {
    bank: 'VCB',
    account: '0371004000013',
    contact: ['Huỳnh Văn Tài', 'Bố', '0903100003'],
    idNumber: '079201000013',
  },
};

const contractData: {
  code: string;
  number: string;
  type: EmployeeContractType;
  start: string;
  end?: string;
  status: EmployeeContractStatus;
  salary: number;
}[] = [
  {
    code: 'NRHN1',
    number: 'HD-2025-001',
    type: 'FIXED_TERM',
    start: '2025-01-15',
    end: '2026-01-14',
    status: 'EXPIRED',
    salary: 11000000,
  },
  {
    code: 'NRHN1',
    number: 'HD-2026-001',
    type: 'INDEFINITE_TERM',
    start: '2026-01-15',
    status: 'ACTIVE',
    salary: 12000000,
  },
  {
    code: 'NRHN2',
    number: 'HD-2024-002',
    type: 'INDEFINITE_TERM',
    start: '2024-03-01',
    status: 'ACTIVE',
    salary: 30000000,
  },
  {
    code: 'NRHN3',
    number: 'HD-2024-003',
    type: 'INDEFINITE_TERM',
    start: '2024-05-15',
    status: 'ACTIVE',
    salary: 20000000,
  },
  {
    code: 'NRHN4',
    number: 'HD-2024-004',
    type: 'INDEFINITE_TERM',
    start: '2024-08-01',
    status: 'ACTIVE',
    salary: 15000000,
  },
  {
    code: 'NRHN5',
    number: 'HD-2025-005',
    type: 'FIXED_TERM',
    start: '2025-02-10',
    end: '2027-02-09',
    status: 'ACTIVE',
    salary: 9000000,
  },
  {
    code: 'NRHN6',
    number: 'HD-2025-006',
    type: 'FIXED_TERM',
    start: '2025-04-01',
    end: '2027-03-31',
    status: 'ACTIVE',
    salary: 13000000,
  },
  {
    code: 'NRHN7',
    number: 'HDTV-2026-007',
    type: 'PROBATION',
    start: '2026-11-02',
    end: '2027-01-01',
    status: 'ACTIVE',
    salary: 7000000,
  },
  {
    code: 'NRHCM1',
    number: 'HD-2025-011',
    type: 'INDEFINITE_TERM',
    start: '2025-06-01',
    status: 'ACTIVE',
    salary: 28000000,
  },
  {
    code: 'NRHCM2',
    number: 'HD-2025-012',
    type: 'FIXED_TERM',
    start: '2025-07-01',
    end: '2027-06-30',
    status: 'ACTIVE',
    salary: 11000000,
  },
  {
    code: 'NRHCM3',
    number: 'HD-2025-013',
    type: 'FIXED_TERM',
    start: '2025-09-15',
    end: '2026-09-14',
    status: 'EXPIRED',
    salary: 6000000,
  },
  {
    code: 'NRHCM3',
    number: 'HD-2026-013',
    type: 'FIXED_TERM',
    start: '2026-09-15',
    end: '2027-09-14',
    status: 'ACTIVE',
    salary: 6000000,
  },
];

const leaveRequestData: {
  code: string;
  type: string;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: LeaveRequestStatus;
  approver: string;
  halfDay?: 'MORNING' | 'AFTERNOON';
  decidedAt?: string;
  rejectedReason?: string;
  createdAt: string;
}[] = [
  {
    code: 'NRHN1',
    type: 'ANNUAL',
    from: '2026-11-20',
    to: '2026-11-20',
    days: 1,
    reason: 'Việc gia đình',
    status: 'APPROVED',
    approver: 'NRHN4',
    decidedAt: '2026-11-17',
    createdAt: '2026-11-16',
  },
  {
    code: 'NRHN5',
    type: 'ANNUAL',
    from: '2026-12-09',
    to: '2026-12-09',
    days: 1,
    reason: 'Đưa con đi khám bệnh',
    status: 'APPROVED',
    approver: 'NRHN3',
    decidedAt: '2026-12-07',
    createdAt: '2026-12-05',
  },
  {
    code: 'NRHN4',
    type: 'ANNUAL',
    from: '2026-12-21',
    to: '2026-12-22',
    days: 2,
    reason: 'Về quê dự đám cưới',
    status: 'PENDING',
    approver: 'NRHN2',
    createdAt: '2026-12-14',
  },
  {
    code: 'NRHN6',
    type: 'ANNUAL',
    from: '2026-12-18',
    to: '2026-12-18',
    days: 0.5,
    halfDay: 'AFTERNOON',
    reason: 'Làm thủ tục giấy tờ',
    status: 'PENDING',
    approver: 'NRHN2',
    createdAt: '2026-12-15',
  },
  {
    code: 'NRHCM2',
    type: 'ANNUAL',
    from: '2026-12-24',
    to: '2026-12-26',
    days: 3,
    reason: 'Đi du lịch cùng gia đình',
    status: 'REJECTED',
    approver: 'NRHCM1',
    decidedAt: '2026-12-10',
    rejectedReason: 'Cao điểm bán hàng cuối năm',
    createdAt: '2026-12-09',
  },
  {
    code: 'NRHN6',
    type: 'SICK',
    from: '2026-12-03',
    to: '2026-12-03',
    days: 1,
    reason: 'Sốt cao',
    status: 'CANCELLED',
    approver: 'NRHN2',
    createdAt: '2026-12-02',
  },
];

// ---------- Helpers ----------

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const toHHMM = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Các ngày làm việc (T2–T7) trong khoảng [from, to]. */
function workingDays(from: string, to: string) {
  const result: string[] = [];
  for (
    let d = new Date(`${from}T00:00:00Z`);
    d <= new Date(`${to}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    if (d.getUTCDay() !== 0) result.push(d.toISOString().slice(0, 10));
  }
  return result;
}

/** Thuế TNCN lũy tiến từng phần (biểu thuế đơn giản hóa cho dữ liệu mẫu). */
function personalIncomeTax(taxable: number) {
  const brackets: [number, number][] = [
    [10000000, 0.05],
    [30000000, 0.1],
    [60000000, 0.2],
    [100000000, 0.3],
    [Infinity, 0.35],
  ];
  let tax = 0;
  let lower = 0;
  for (const [upper, rate] of brackets) {
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  return Math.round(tax);
}

const PERSONAL_DEDUCTION = 15500000;
const INSURANCE_RATE = 0.105; // BHXH 8% + BHYT 1.5% + BHTN 1%

// ---------- Seed ----------

export async function seedHR(prisma: PrismaClient) {
  const branches = {
    HN01: await getBranch(prisma, 'HN01'),
    HCM01: await getBranch(prisma, 'HCM01'),
  };

  for (const branch of Object.values(branches)) {
    for (const s of shiftData) {
      await prisma.shift.upsert({
        where: { branchId_code: { branchId: branch.id, code: s.code } },
        update: {},
        create: { ...s, branchId: branch.id },
      });
    }
  }

  for (const lt of leaveTypeData) {
    await prisma.leaveType.upsert({
      where: { code: lt.code },
      update: {},
      create: lt,
    });
  }

  for (const h of holidayData) {
    const branchId = h.branchCode
      ? branches[h.branchCode as keyof typeof branches].id
      : null;
    const exists = await prisma.holiday.findFirst({
      where: { branchId, code: h.code, year: h.year },
    });
    if (!exists) {
      await prisma.holiday.create({
        data: {
          branchId,
          code: h.code,
          name: h.name,
          fromDate: day(h.fromDate),
          toDate: day(h.toDate),
          year: h.year,
        },
      });
    }
  }

  const hnPeriod = await prisma.payrollPeriod.findUnique({
    where: {
      branchId_year_month: {
        branchId: branches.HN01.id,
        year: 2026,
        month: 10,
      },
    },
  });
  if (hnPeriod) {
    console.log('Seed HR: employee records already exist, skipped');
    return;
  }

  const employeeCodes = Object.keys(employeeShift);
  const employees = Object.fromEntries(
    await Promise.all(
      employeeCodes.map(
        async (code) => [code, await getEmployee(prisma, code)] as const,
      ),
    ),
  );
  const branchCodeOf = (code: string) =>
    code.startsWith('NRHCM') ? 'HCM01' : 'HN01';
  const leaveTypes = Object.fromEntries(
    (await prisma.leaveType.findMany()).map((lt) => [lt.code, lt] as const),
  );

  await prisma.$transaction(
    async (tx) => {
      // Salary, pay components, bank, emergency contact, documents, contracts
      for (const s of salaryData) {
        await tx.employeeSalary.create({
          data: {
            employeeId: employees[s.code].id,
            baseSalary: s.baseSalary,
            effectiveFrom: vnTime(s.effectiveFrom),
          },
        });
      }
      for (const c of payComponentData) {
        await tx.employeePayComponent.create({
          data: {
            employeeId: employees[c.code].id,
            code: c.component,
            type: c.type,
            amount: c.amount,
            effectiveFrom: employees[c.code].hireDate,
          },
        });
      }
      for (const [code, p] of Object.entries(profileData)) {
        const e = employees[code];
        await tx.employeeBankAccount.create({
          data: {
            employeeId: e.id,
            bankCode: p.bank,
            accountNumber: p.account,
            accountName: e.fullName.toUpperCase(),
            isPrimary: true,
            effectiveFrom: e.hireDate,
          },
        });
        await tx.employeeEmergencyContact.create({
          data: {
            employeeId: e.id,
            name: p.contact[0],
            relationship: p.contact[1],
            phone: p.contact[2],
            isPrimary: true,
          },
        });
        await tx.employeeDocument.create({
          data: {
            employeeId: e.id,
            documentType: 'ID_CARD',
            documentNumber: p.idNumber,
            fileName: `cccd-${code}.pdf`,
            filePath: `hr/employees/${code}/cccd-${code}.pdf`,
            issueDate: vnTime('2021-06-15'),
            expiryDate: vnTime('2036-06-15'),
          },
        });
      }
      for (const c of contractData) {
        const e = employees[c.code];
        const document = await tx.employeeDocument.create({
          data: {
            employeeId: e.id,
            documentType: 'CONTRACT',
            documentNumber: c.number,
            fileName: `${c.number}.pdf`,
            filePath: `hr/employees/${c.code}/${c.number}.pdf`,
            issueDate: vnTime(c.start),
            expiryDate: c.end ? vnTime(c.end) : null,
            status: c.status === 'EXPIRED' ? 'EXPIRED' : 'ACTIVE',
          },
        });
        await tx.employeeContract.create({
          data: {
            employeeId: e.id,
            contractNumber: c.number,
            contractType: c.type,
            startDate: vnTime(c.start),
            endDate: c.end ? vnTime(c.end) : null,
            status: c.status,
            baseSalary: c.salary,
            documentId: document.id,
          },
        });
      }
      await tx.employeeDocument.create({
        data: {
          employeeId: employees.NRHN3.id,
          documentType: 'CERTIFICATE',
          documentNumber: 'PCCC-2025-0331',
          fileName: 'chung-chi-pccc.pdf',
          filePath: 'hr/employees/NRHN3/chung-chi-pccc.pdf',
          issueDate: vnTime('2025-03-31'),
          expiryDate: vnTime('2027-03-31'),
        },
      });

      // Termination (đơn nghỉ việc đang chờ duyệt)
      await tx.employeeTermination.create({
        data: {
          employeeId: employees.NRHCM2.id,
          terminationDate: vnTime('2027-01-15'),
          type: 'RESIGNATION',
          reason: 'Nghỉ việc để đi du học',
          note: 'Đã bàn giao kế hoạch trước 10/01/2027',
          status: 'PENDING',
        },
      });

      // Leave balances 2026
      const usedDays: Record<string, number> = {};
      for (const r of leaveRequestData.filter((r) => r.status === 'APPROVED')) {
        usedDays[`${r.code}:${r.type}`] =
          (usedDays[`${r.code}:${r.type}`] ?? 0) + r.days;
      }
      const balances: Record<string, string> = {};
      for (const code of employeeCodes) {
        for (const typeCode of ['ANNUAL', 'SICK']) {
          const allocated =
            typeCode === 'ANNUAL' ? (code === 'NRHN7' ? 2 : 12) : 30;
          const carryOver =
            typeCode === 'ANNUAL' && ['NRHN2', 'NRHN3', 'NRHN4'].includes(code)
              ? 3
              : 0;
          const used = usedDays[`${code}:${typeCode}`] ?? 0;
          const balance = await tx.leaveBalance.create({
            data: {
              employeeId: employees[code].id,
              leaveTypeId: leaveTypes[typeCode].id,
              year: 2026,
              allocatedDays: allocated,
              carryOverDays: carryOver,
              usedDays: used,
              remainingDays: allocated + carryOver - used,
            },
          });
          balances[`${code}:${typeCode}`] = balance.id;
        }
      }

      // Leave requests
      for (const r of leaveRequestData) {
        const decidedAt = r.decidedAt ? vnTime(r.decidedAt, '09:00') : null;
        await tx.leaveRequest.create({
          data: {
            employeeId: employees[r.code].id,
            leaveTypeId: leaveTypes[r.type].id,
            leaveBalanceId: balances[`${r.code}:${r.type}`],
            approverId: employees[r.approver].id,
            fromDate: day(r.from),
            toDate: day(r.to),
            requestedDays: r.days,
            isHalfDay: !!r.halfDay,
            halfDayType: r.halfDay,
            reason: r.reason,
            status: r.status,
            approvedAt: r.status === 'APPROVED' ? decidedAt : null,
            rejectedAt: r.status === 'REJECTED' ? decidedAt : null,
            rejectedReason: r.rejectedReason,
            cancelledAt:
              r.status === 'CANCELLED' ? vnTime(r.from, '07:00') : null,
            cancelledBy: r.status === 'CANCELLED' ? employees[r.code].id : null,
            cancelledReason:
              r.status === 'CANCELLED' ? 'Đã khỏe, đi làm bình thường' : null,
            createdAt: vnTime(r.createdAt, '08:00'),
          },
        });
      }

      // Shift assignments 01–19/12/2026, attendance đến 14/12/2026
      const shifts = await tx.shift.findMany();
      const days = workingDays('2026-12-01', '2026-12-19');
      const onLeave = new Set(['NRHN5:2026-12-09']);
      const absent = new Set(['NRHN7:2026-12-04']);
      const overtime: Record<
        string,
        {
          minutes: number;
          status: 'APPROVED' | 'PENDING';
          reason: string;
          approver: string;
        }
      > = {
        'NRHN3:2026-12-11': {
          minutes: 180,
          status: 'APPROVED',
          reason: 'Nhận hàng và kiểm đếm lô hàng cuối năm',
          approver: 'NRHN2',
        },
        'NRHN5:2026-12-12': {
          minutes: 120,
          status: 'PENDING',
          reason: 'Sắp xếp kho chuẩn bị đợt nhập Noel',
          approver: 'NRHN3',
        },
      };

      for (const [j, code] of employeeCodes.entries()) {
        const e = employees[code];
        const shift = shifts.find(
          (s) => s.branchId === e.branchId && s.code === employeeShift[code],
        )!;
        const assigner = employees[branchManager[branchCodeOf(code)]];
        const start = toMinutes(shift.startTime);
        const end = toMinutes(shift.endTime);

        for (const [i, date] of days.entries()) {
          const assignment = await tx.shiftAssignment.create({
            data: {
              employeeId: e.id,
              shiftId: shift.id,
              workingDate: day(date),
              assignedBy: assigner.id === e.id ? null : assigner.id,
              createdAt: vnTime('2026-11-28', '10:00'),
            },
          });
          if (date > '2026-12-14') continue;

          const key = `${code}:${date}`;
          if (onLeave.has(key) || absent.has(key)) {
            await tx.attendance.create({
              data: {
                shiftAssignmentId: assignment.id,
                employeeId: e.id,
                workingDate: day(date),
                attendanceStatus: onLeave.has(key) ? 'ON_LEAVE' : 'ABSENT',
              },
            });
            continue;
          }

          // Giờ vào/ra lệch nhẹ có quy luật; thỉnh thoảng đi muộn.
          const inOffset =
            ((i * 3 + j * 5) % 11) - 6 + ((i + j) % 9 === 0 ? 18 : 0);
          const ot = overtime[key];
          const outOffset = ot ? ot.minutes : ((i + j * 2) % 7) + 2;
          const checkIn = start + inOffset;
          const checkOut = end + outOffset;
          const ip =
            branchCodeOf(code) === 'HN01' ? '10.10.1.15' : '10.20.1.15';
          const attendance = await tx.attendance.create({
            data: {
              shiftAssignmentId: assignment.id,
              employeeId: e.id,
              workingDate: day(date),
              checkInAt: vnTime(date, toHHMM(checkIn)),
              checkOutAt: vnTime(date, toHHMM(checkOut)),
              checkInMethod: 'FACE_ID',
              checkOutMethod: 'FACE_ID',
              checkInIp: ip,
              checkOutIp: ip,
              workedMinutes: checkOut - checkIn - shift.breakMinutes,
              lateMinutes: inOffset > shift.lateGraceMinutes ? inOffset : 0,
              overtimeMinutes: ot ? ot.minutes : 0,
              attendanceStatus: 'PRESENT',
            },
          });

          if (ot) {
            const approved = ot.status === 'APPROVED';
            await tx.overtimeRequest.create({
              data: {
                attendanceId: attendance.id,
                employeeId: e.id,
                approverId: employees[ot.approver].id,
                workingDate: day(date),
                startTime: vnTime(date, shift.endTime),
                endTime: vnTime(date, toHHMM(end + ot.minutes)),
                requestedMinutes: ot.minutes,
                approvedMinutes: approved ? ot.minutes : 0,
                overtimeMultiplier: 1.5,
                reason: ot.reason,
                status: ot.status,
                approvedAt: approved ? vnTime(date, '21:00') : null,
              },
            });
          }
        }
      }

      // Payroll periods & payrolls
      const periods: {
        branchCode: 'HN01' | 'HCM01';
        year: number;
        month: number;
        standardDays: number;
        status: PayrollPeriodStatus;
        lockedAt?: string;
        paidAt?: string;
      }[] = [
        {
          branchCode: 'HN01',
          year: 2026,
          month: 10,
          standardDays: 27,
          status: 'PAID',
          lockedAt: '2026-11-03',
          paidAt: '2026-11-05',
        },
        {
          branchCode: 'HN01',
          year: 2026,
          month: 11,
          standardDays: 25,
          status: 'LOCKED',
          lockedAt: '2026-12-03',
        },
        {
          branchCode: 'HN01',
          year: 2026,
          month: 12,
          standardDays: 26,
          status: 'OPEN',
        },
        {
          branchCode: 'HCM01',
          year: 2026,
          month: 11,
          standardDays: 25,
          status: 'PAID',
          lockedAt: '2026-12-03',
          paidAt: '2026-12-05',
        },
        {
          branchCode: 'HCM01',
          year: 2026,
          month: 12,
          standardDays: 26,
          status: 'OPEN',
        },
      ];
      const otMinutesByPeriod: Record<string, number> = {
        'NRHN3:2026-11': 240,
        'NRHN5:2026-10': 120,
      };
      const paidLeaveByPeriod: Record<string, number> = { 'NRHN1:2026-11': 1 };
      const adjustments: Record<
        string,
        {
          type: 'ADDITION' | 'DEDUCTION';
          amount: number;
          reason: string;
          status: 'APPROVED' | 'REJECTED';
        }[]
      > = {
        'NRHN4:2026-11': [
          {
            type: 'ADDITION',
            amount: 2000000,
            reason: 'Thưởng vượt doanh số tháng 11',
            status: 'APPROVED',
          },
        ],
        'NRHN5:2026-11': [
          {
            type: 'DEDUCTION',
            amount: 200000,
            reason: 'Đi muộn nhiều lần',
            status: 'REJECTED',
          },
        ],
      };

      for (const p of periods) {
        const branch = branches[p.branchCode];
        const manager = employees[branchManager[p.branchCode]];
        const mm = String(p.month).padStart(2, '0');
        const periodStart = `${p.year}-${mm}-01`;
        const lastDay = new Date(Date.UTC(p.year, p.month, 0)).getUTCDate();
        const periodEnd = `${p.year}-${mm}-${lastDay}`;
        const period = await tx.payrollPeriod.create({
          data: {
            branchId: branch.id,
            code: `PRP-${p.branchCode}-${p.year}${mm}`,
            name: `Bảng lương tháng ${mm}/${p.year}`,
            year: p.year,
            month: p.month,
            periodStart: day(periodStart),
            periodEnd: day(periodEnd),
            status: p.status,
            lockedAt: p.lockedAt ? vnTime(p.lockedAt, '17:00') : null,
            lockedBy: p.lockedAt ? manager.id : null,
            paidAt: p.paidAt ? vnTime(p.paidAt, '10:00') : null,
          },
        });
        if (p.status === 'OPEN') continue;

        for (const code of employeeCodes.filter(
          (c) => branchCodeOf(c) === p.branchCode,
        )) {
          const e = employees[code];
          if (e.hireDate.toISOString().slice(0, 10) > periodEnd) continue;
          const key = `${code}:${p.year}-${mm}`;
          const baseSalary = salaryData
            .filter((s) => s.code === code && s.effectiveFrom <= periodEnd)
            .sort((a, b) =>
              b.effectiveFrom.localeCompare(a.effectiveFrom),
            )[0].baseSalary;
          const components = payComponentData.filter((c) => c.code === code);
          const otMinutes = otMinutesByPeriod[key] ?? 0;
          const hourlyRate = baseSalary / p.standardDays / 8;
          const overtimeAmount = Math.round(
            (hourlyRate * otMinutes * 1.5) / 60,
          );
          const approvedAdjustments = (adjustments[key] ?? []).filter(
            (a) => a.status === 'APPROVED',
          );

          const items: {
            type: PayrollItemType;
            code: string;
            name: string;
            amount: number;
            source: PayrollItemSource;
            quantity?: number;
            unitAmount?: number;
          }[] = [
            {
              type: 'EARNING',
              code: 'BASE',
              name: 'Lương cơ bản',
              amount: baseSalary,
              source: 'SALARY',
              quantity: p.standardDays,
              unitAmount: Math.round(baseSalary / p.standardDays),
            },
            ...components
              .filter((c) => c.type === 'ALLOWANCE')
              .map((c) => ({
                type: 'EARNING' as const,
                code: c.component,
                name: COMPONENT_NAME[c.component],
                amount: c.amount,
                source: 'ALLOWANCE' as const,
              })),
            ...approvedAdjustments
              .filter((a) => a.type === 'ADDITION')
              .map((a) => ({
                type: 'EARNING' as const,
                code: 'BONUS',
                name: a.reason,
                amount: a.amount,
                source: 'BONUS' as const,
              })),
          ];
          if (overtimeAmount > 0) {
            items.push({
              type: 'EARNING',
              code: 'OT',
              name: 'Làm thêm giờ (x1.5)',
              amount: overtimeAmount,
              source: 'OVERTIME',
              quantity: otMinutes / 60,
              unitAmount: Math.round(hourlyRate * 1.5),
            });
          }
          const totalEarnings = items.reduce((s, i) => s + i.amount, 0);

          const insurance =
            e.employmentType === 'PART_TIME'
              ? 0
              : Math.round(baseSalary * INSURANCE_RATE);
          const lunchExempt =
            components.find((c) => c.component === 'LUNCH')?.amount ?? 0;
          const taxableIncome = Math.max(
            0,
            totalEarnings - lunchExempt - insurance - PERSONAL_DEDUCTION,
          );
          const taxAmount = personalIncomeTax(taxableIncome);
          if (insurance > 0)
            items.push({
              type: 'DEDUCTION',
              code: 'INSURANCE',
              name: 'BHXH, BHYT, BHTN (10,5%)',
              amount: insurance,
              source: 'INSURANCE',
            });
          if (taxAmount > 0)
            items.push({
              type: 'DEDUCTION',
              code: 'PIT',
              name: 'Thuế TNCN',
              amount: taxAmount,
              source: 'TAX',
            });
          for (const c of components.filter((c) => c.type === 'DEDUCTION')) {
            items.push({
              type: 'DEDUCTION',
              code: c.component,
              name: COMPONENT_NAME[c.component],
              amount: c.amount,
              source: 'MANUAL',
            });
          }
          const totalDeductions = items
            .filter((i) => i.type === 'DEDUCTION')
            .reduce((s, i) => s + i.amount, 0);

          const isPaid = p.status === 'PAID';
          const payroll = await tx.payroll.create({
            data: {
              payrollPeriodId: period.id,
              employeeId: e.id,
              baseSalary,
              totalEarnings,
              totalDeductions,
              grossSalary: totalEarnings,
              netSalary: totalEarnings - totalDeductions,
              workingDays: p.standardDays - (paidLeaveByPeriod[key] ?? 0),
              paidLeaveDays: paidLeaveByPeriod[key] ?? 0,
              unpaidLeaveDays: 0,
              overtimeMinutes: otMinutes,
              overtimeAmount,
              status: isPaid ? 'PAID' : 'APPROVED',
              calculatedAt: vnTime(p.lockedAt!, '09:00'),
              approvedAt: vnTime(p.lockedAt!, '16:00'),
              approvedBy: manager.id,
              paidAt: isPaid ? vnTime(p.paidAt!, '10:00') : null,
              payrollItems: { create: items },
              payrollTaxes: { create: [{ taxableIncome, taxAmount }] },
            },
          });
          for (const a of adjustments[key] ?? []) {
            await tx.payrollAdjustment.create({
              data: {
                payrollId: payroll.id,
                employeeId: e.id,
                type: a.type,
                amount: a.amount,
                reason: a.reason,
                status: a.status,
                approvedBy: manager.id,
                approvedAt: vnTime(p.lockedAt!, '11:00'),
              },
            });
          }
        }
      }

      // Audit logs
      const admin = employees.NRHN2;
      const hnNovPeriod = await tx.payrollPeriod.findFirstOrThrow({
        where: { branchId: branches.HN01.id, year: 2026, month: 11 },
      });
      const approvedLeave = await tx.leaveRequest.findFirstOrThrow({
        where: { employeeId: employees.NRHN5.id, status: 'APPROVED' },
      });
      await tx.auditLog.createMany({
        data: [
          {
            entityType: 'EMPLOYEE',
            entityId: employees.NRHN7.id,
            action: 'CREATE',
            changedBy: admin.id,
            newValue: {
              employeeCode: 'NRHN7',
              fullName: employees.NRHN7.fullName,
            },
            ipAddress: '10.10.1.20',
            createdAt: vnTime('2026-11-02', '08:15'),
          },
          {
            entityType: 'EMPLOYEE_SALARY',
            entityId: employees.NRHN4.id,
            action: 'UPDATE',
            changedBy: admin.id,
            oldValue: { baseSalary: 15000000 },
            newValue: { baseSalary: 17000000 },
            ipAddress: '10.10.1.20',
            createdAt: vnTime('2026-09-28', '14:00'),
          },
          {
            entityType: 'LEAVE_REQUEST',
            entityId: approvedLeave.id,
            action: 'APPROVE',
            changedBy: employees.NRHN3.id,
            oldValue: { status: 'PENDING' },
            newValue: { status: 'APPROVED' },
            ipAddress: '10.10.1.31',
            createdAt: vnTime('2026-12-07', '09:00'),
          },
          {
            entityType: 'PAYROLL_PERIOD',
            entityId: hnNovPeriod.id,
            action: 'LOCK',
            changedBy: admin.id,
            oldValue: { status: 'OPEN' },
            newValue: { status: 'LOCKED' },
            ipAddress: '10.10.1.20',
            createdAt: vnTime('2026-12-03', '17:00'),
          },
        ],
      });
    },
    { timeout: 120000 },
  );

  console.log(
    `Seed HR: ${shiftData.length * 2} shifts, ${employeeCodes.length} employees with attendance & payroll`,
  );
}

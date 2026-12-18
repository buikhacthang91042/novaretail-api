import { PrismaClient } from '@prisma/client';
import { vnTime } from './helpers';

const UA_CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const UA_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';

const loginData = [
  {
    username: 'thanh.le',
    success: true,
    at: ['2026-12-14', '07:58'],
    ip: '10.10.1.15',
    ua: UA_CHROME,
    device: 'MacBook quầy thu ngân',
  },
  {
    username: 'thanh.le',
    success: false,
    failedReason: 'INVALID_PASSWORD',
    at: ['2026-12-15', '07:55'],
    ip: '10.10.1.15',
    ua: UA_CHROME,
    device: 'MacBook quầy thu ngân',
  },
  {
    username: 'thanh.le',
    success: true,
    at: ['2026-12-15', '07:56'],
    ip: '10.10.1.15',
    ua: UA_CHROME,
    device: 'MacBook quầy thu ngân',
  },
  {
    username: 'huong.nguyen',
    success: true,
    at: ['2026-12-15', '08:31'],
    ip: '10.10.1.20',
    ua: UA_CHROME,
    device: 'Laptop quản lý',
  },
  {
    username: 'duc.tran',
    success: true,
    at: ['2026-12-15', '08:25'],
    ip: '10.10.1.31',
    ua: UA_IPHONE,
    device: 'iPhone',
  },
  {
    username: 'ngan.huynh',
    success: false,
    failedReason: 'ACCOUNT_LOCKED',
    at: ['2026-12-15', '14:58'],
    ip: '10.20.1.15',
    ua: UA_IPHONE,
    device: 'iPhone',
  },
  {
    username: 'unknown.user',
    success: false,
    failedReason: 'USER_NOT_FOUND',
    at: ['2026-12-13', '23:12'],
    ip: '113.160.10.25',
    ua: UA_CHROME,
  },
];

export async function seedAuth(prisma: PrismaClient) {
  if (
    await prisma.loginHistory.findFirst({ where: { username: 'unknown.user' } })
  ) {
    console.log('Seed Auth: login history already exists, skipped');
    return;
  }
  for (const l of loginData) {
    const user = await prisma.user.findUnique({
      where: { username: l.username },
    });
    await prisma.loginHistory.create({
      data: {
        userId: user?.id,
        username: l.username,
        loginType: 'PASSWORD',
        success: l.success,
        failedReason: l.failedReason,
        ipAddress: l.ip,
        userAgent: l.ua,
        deviceName: l.device,
        createdAt: vnTime(l.at[0], l.at[1]),
      },
    });
    if (user && l.success) {
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: vnTime(l.at[0], l.at[1]) },
      });
    }
  }
  console.log(`Seed Auth: ${loginData.length} login histories`);
}

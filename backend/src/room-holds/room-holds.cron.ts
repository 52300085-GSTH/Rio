import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RoomHoldsCronService {
  constructor(private prisma: PrismaService) {}

  // chạy mỗi phút
  @Cron(CronExpression.EVERY_MINUTE)
  async handleExpiredHolds() {
    const now = new Date();

    const expiredHolds = await this.prisma.roomHold.findMany({
      where: {
        expiresAt: {
          lt: now,
        },
        status: 'ACTIVE',
      },
    });

    if (expiredHolds.length === 0) return;

    for (const hold of expiredHolds) {
      await this.prisma.roomHold.update({
        where: { id: hold.id },
        data: { status: 'EXPIRED' },
      });
    }

    console.log(`Expired holds cleaned: ${expiredHolds.length}`);
  }
}
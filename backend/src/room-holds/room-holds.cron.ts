import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { RoomStatus } from '@prisma/client';

@Injectable()
export class RoomHoldsCronService {
  constructor(private prisma: PrismaService) {}

  // chạy mỗi phút
  @Cron(CronExpression.EVERY_MINUTE)
  async handleExpiredHolds() {
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.roomHold.updateMany({
        where: {
          expiresAt: { lte: now },
          status: 'ACTIVE',
        },
        data: { status: 'EXPIRED' },
      }),
      this.prisma.room.updateMany({
        where: {
          status: RoomStatus.LOCKED,
          expiryTime: { lte: now },
        },
        data: {
          status: RoomStatus.AVAILABLE,
          lockedByUserId: null,
          lockTime: null,
          expiryTime: null,
        },
      }),
    ]);
  }
}
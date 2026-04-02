import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Cron } from '@nestjs/schedule';
@Injectable()
export class RoomHoldsService {
  constructor(private prisma: PrismaService) {}

  async createHold(userId: string, roomId: string) {
    // 1. check room exists
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new Error('Room not found');
    }

    // 2. check existing active hold
    const existingHold = await this.prisma.roomHold.findFirst({
      where: {
        roomId,
        status: 'ACTIVE',
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (existingHold) {
      throw new Error('Room is already held');
    }

    // 3. create hold
    return this.prisma.roomHold.create({
      data: {
        userId,
        roomId,
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });
  }

  async getAvailability(roomId: string, date: string) {
    const startOfDay = new Date(date);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // 1. bookings trong ngày
    const bookings = await this.prisma.booking.findMany({
      where: {
        rooms: {
          some: {
            roomId,
          },
        },
        checkInDate: {
          lte: endOfDay,
        },
        checkOutDate: {
          gte: startOfDay,
        },
      },
    });

    // 2. holds còn hiệu lực
    const holds = await this.prisma.roomHold.findMany({
      where: {
        roomId,
        status: 'ACTIVE',
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    let status = 'AVAILABLE';

    if (bookings.length > 0) {
      status = 'BOOKED';
    } else if (holds.length > 0) {
      status = 'HELD';
    }

    return {
      roomId,
      date,
      status,
    };
  }
  async releaseHold(userId: string, roomId: string) {
  return this.prisma.roomHold.updateMany({
    where: {
      userId,
      roomId,
      status: 'ACTIVE',
    },
    data: {
      status: 'EXPIRED',
    },
  });
  }
  @Cron('*/1 * * * *') // chạy mỗi 1 phút
  async autoExpireHolds() {
  console.log('⏰ Running cron: autoExpireHolds');

  const now = new Date();

  const expired = await this.prisma.roomHold.updateMany({
    where: {
      status: 'ACTIVE',
      expiresAt: {
        lt: now,
      },
    },
    data: {
      status: 'EXPIRED',
    },
  });

  if (expired.count > 0) {
    console.log(`🧹 Đã expire ${expired.count} hold`);
  }
}
}
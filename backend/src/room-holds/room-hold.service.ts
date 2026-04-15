import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { Cron } from '@nestjs/schedule';
@Injectable()
export class RoomHoldsService {
  private static readonly LOCK_MINUTES = 5;

  constructor(private prisma: PrismaService) {}

  private getLockExpiry(now = new Date()) {
    return new Date(now.getTime() + RoomHoldsService.LOCK_MINUTES * 60 * 1000);
  }

  async cleanupExpiredLocks(now = new Date()) {
    await this.prisma.$transaction([
      this.prisma.roomHold.updateMany({
        where: {
          status: 'ACTIVE',
          expiresAt: { lte: now },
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

  async createHold(
    userId: string,
    roomId: string,
    checkInDate: Date,
    checkOutDate: Date,
  ) {
    if (checkOutDate <= checkInDate) {
      throw new BadRequestException('checkOutDate must be after checkInDate');
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const expiresAt = this.getLockExpiry(now);

      // Row-level lock on room to avoid concurrent lock races.
      await tx.$queryRaw`
        SELECT id FROM "rooms"
        WHERE id = ${roomId}
        FOR UPDATE
      `;

      const room = await tx.room.findUnique({
        where: { id: roomId },
      });

      if (!room) {
        throw new NotFoundException('Room not found');
      }

      if (room.status === RoomStatus.BOOKED || room.status === RoomStatus.OCCUPIED) {
        throw new ConflictException('Room is already booked');
      }

      if (
        room.status === RoomStatus.LOCKED &&
        room.expiryTime &&
        room.expiryTime > now &&
        room.lockedByUserId !== userId
      ) {
        throw new ConflictException('Room is locked by another user');
      }

      const overlappingBooking = await tx.bookingRoom.findFirst({
        where: {
          roomId,
          booking: {
            status: {
              in: [
                BookingStatus.PENDING,
                BookingStatus.CONFIRMED,
                BookingStatus.CHECKED_IN,
              ],
            },
            checkInDate: { lt: checkOutDate },
            checkOutDate: { gt: checkInDate },
          },
        },
      });

      if (overlappingBooking) {
        throw new ConflictException('Room is already booked for selected dates');
      }

      const activeHoldByOther = await tx.roomHold.findFirst({
        where: {
          roomId,
          status: 'ACTIVE',
          expiresAt: { gt: now },
          userId: { not: userId },
          checkInDate: { lt: checkOutDate },
          checkOutDate: { gt: checkInDate },
        },
      });

      if (activeHoldByOther) {
        throw new ConflictException('Room is locked by another user');
      }

      await tx.room.update({
        where: { id: roomId },
        data: {
          status: RoomStatus.LOCKED,
          lockedByUserId: userId,
          lockTime: now,
          expiryTime: expiresAt,
        },
      });

      await tx.roomHold.updateMany({
        where: {
          roomId,
          userId,
          status: 'ACTIVE',
          checkInDate: { lt: checkOutDate },
          checkOutDate: { gt: checkInDate },
        },
        data: { status: 'REPLACED' },
      });

      return tx.roomHold.create({
        data: {
          userId: String(userId),
          roomId,
          status: 'ACTIVE',
          checkInDate,
          checkOutDate,
          expiresAt,
        },
      });
    });
  }

  async getAvailability(roomId: string, date: string) {
    await this.cleanupExpiredLocks();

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
      status = 'LOCKED';
    }

    return {
      roomId,
      date,
      status,
    };
  }
  // Lấy trạng thái của tất cả phòng trong khoảng thời gian checkInDate - checkOutDate
  async getRoomStatus(checkInDate: Date, checkOutDate: Date) {
    await this.cleanupExpiredLocks();
    const now = new Date();

    // 1. Lấy tất cả phòng
    const rooms = await this.prisma.room.findMany();

    // 2. Booking bị trùng
    const bookings = await this.prisma.bookingRoom.findMany({
      where: {
        booking: {
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
          AND: [
            { checkInDate: { lt: checkOutDate } },
            { checkOutDate: { gt: checkInDate } },
          ],
        },
      },
      select: { roomId: true },
    });

    // 3. Hold còn hiệu lực
    const holds = await this.prisma.roomHold.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { gt: now },
        AND: [
          {
            checkInDate: { lt: checkOutDate },
            checkOutDate: { gt: checkInDate },
          },
        ],
      },
      select: { roomId: true },
    });

    const bookedSet = new Set(bookings.map((b) => b.roomId));
    const lockedSet = new Set(holds.map((h) => h.roomId));

    // 4. Map trạng thái
    return rooms.map((room) => {
      let status = 'AVAILABLE';

      if (bookedSet.has(room.id)) {
        status = 'BOOKED';
      } else if (lockedSet.has(room.id)) {
        status = 'LOCKED';
      }

      return {
        roomId: room.id,
        roomNumber: room.roomNumber,
        status,
        lockedByUserId: room.lockedByUserId,
        lockTime: room.lockTime,
        expiryTime: room.expiryTime,
      };
    });
  }

  async releaseHold(userId: string, roomId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.roomHold.updateMany({
        where: {
          userId,
          roomId,
          status: 'ACTIVE',
        },
        data: {
          status: 'RELEASED',
        },
      });

      await tx.room.updateMany({
        where: {
          id: roomId,
          lockedByUserId: userId,
          status: RoomStatus.LOCKED,
        },
        data: {
          status: RoomStatus.AVAILABLE,
          lockedByUserId: null,
          lockTime: null,
          expiryTime: null,
        },
      });
    });
  }

  @Cron('*/1 * * * *') // chạy mỗi 1 phút
  async autoExpireHolds() {
    await this.cleanupExpiredLocks();
  }
}

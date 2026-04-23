import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from 'src/prisma/prisma.service';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class BookingsCleanupService {
  private readonly logger = new Logger(BookingsCleanupService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Quét định kỳ mỗi phút để tìm và xử lý các đơn đặt phòng đã hết hạn giữ chỗ.
   * Chỉ cần chuyển Booking sang EXPIRED — trạng thái phòng được tính toán
   * động qua getRoomStatus dựa trên bảng Booking/RoomHold.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleExpiredBookings() {
    this.logger.debug('Đang chạy job quét đơn đặt phòng hết hạn...');

    const now = new Date();

    // Tìm các đơn hàng PENDING đã quá thời gian expiresAt
    const expiredBookings = await this.prisma.booking.findMany({
      where: {
        status: BookingStatus.PENDING,
        expiresAt: {
          lt: now,
        },
      },
    });

    if (expiredBookings.length === 0) {
      return;
    }

    this.logger.log(`Tìm thấy ${expiredBookings.length} đơn hàng hết hạn cần xử lý.`);

    for (const booking of expiredBookings) {
      try {
        // Chuyển trạng thái Booking sang EXPIRED
        await this.prisma.booking.update({
          where: { id: booking.id },
          data: { status: BookingStatus.EXPIRED },
        });

        this.logger.log(`Đơn hàng ${booking.bookingCode} đã hết hạn. Time-slot đã được giải phóng.`);
      } catch (error) {
        this.logger.error(
          `Lỗi khi xử lý đơn hàng hết hạn ${booking.id}: ${error.message}`,
        );
      }
    }
  }
}

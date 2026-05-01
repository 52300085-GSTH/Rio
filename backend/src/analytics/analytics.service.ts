import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getRevenueStats() {
    // 1. Tổng doanh thu từ các đơn đã thanh toán hoặc đã check-out
    const bookings = await this.prisma.booking.findMany({
      where: {
        status: { in: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'] },
      },
      select: {
        totalAmount: true,
        serviceCharge: true,
        subtotal: true,
        createdAt: true,
        rooms: {
          include: {
            room: {
              include: {
                roomType: true,
              },
            },
          },
        },
      },
    });

    const totalRevenue = bookings.reduce((sum, b) => sum + Number(b.totalAmount), 0);
    const totalServiceRevenue = bookings.reduce((sum, b) => sum + Number(b.serviceCharge), 0);
    const totalRoomRevenue = bookings.reduce((sum, b) => sum + Number(b.subtotal), 0);

    // 2. Doanh thu theo loại phòng
    const revenueByRoomType: Record<string, number> = {};
    bookings.forEach((b) => {
      b.rooms.forEach((br) => {
        const typeName = br.room?.roomType?.name || 'Khác';
        revenueByRoomType[typeName] = (revenueByRoomType[typeName] || 0) + Number(br.totalPrice);
      });
    });

    const roomTypeChartData = Object.entries(revenueByRoomType).map(([name, value]) => ({
      name,
      value,
    }));

    // 3. Xu hướng doanh thu (7 ngày gần nhất)
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    const revenueTrend = last7Days.map((date) => {
      const dayTotal = bookings
        .filter((b) => b.createdAt.toISOString().split('T')[0] === date)
        .reduce((sum, b) => sum + Number(b.totalAmount), 0);
      
      return {
        date,
        revenue: dayTotal,
      };
    });

    return {
      overview: {
        totalRevenue,
        totalServiceRevenue,
        totalRoomRevenue,
        bookingCount: bookings.length,
      },
      roomTypeChartData,
      revenueTrend,
    };
  }
}

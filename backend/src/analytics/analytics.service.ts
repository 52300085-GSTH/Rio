import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { startOfDay, endOfDay, subDays, format, eachDayOfInterval } from 'date-fns';


@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) { }

  async getRevenueStats(rangeOrStart?: number | string, maybeEnd?: string) {
    let startDate: Date;
    let endDate: Date;

    if (typeof rangeOrStart === 'string' && maybeEnd) {
      startDate = startOfDay(new Date(rangeOrStart));
      endDate = endOfDay(new Date(maybeEnd));
    } else {
      const range = typeof rangeOrStart === 'number' ? rangeOrStart : 30;
      endDate = endOfDay(new Date());
      startDate = startOfDay(subDays(endDate, range - 1));
    }

    const durationMs = endDate.getTime() - startDate.getTime();
    const daysInPeriod = Math.max(1, Math.ceil(durationMs / (1000 * 60 * 60 * 24)));
    const prevEndDate = new Date(startDate.getTime() - 1);
    const prevStartDate = new Date(prevEndDate.getTime() - durationMs);

    // 1. Fetch total rooms for Occupancy & RevPAR
    const totalRooms = await this.prisma.room.count();

    // 2. Fetch data from DB for both periods
    const [currentBookings, prevBookings] = await Promise.all([
      this.fetchBookingsData(startDate, endDate),
      this.fetchBookingsData(prevStartDate, prevEndDate),
    ]);

    // 3. Calculate metrics for both periods
    const currentMetrics = this.calculateHotelMetrics(currentBookings, totalRooms, daysInPeriod, startDate, endDate);
    const prevMetrics = this.calculateHotelMetrics(prevBookings, totalRooms, daysInPeriod, prevStartDate, prevEndDate);

    // 4. Calculate comparisons
    const comparisons = {
      revenueGrowth: this.calculateGrowth(currentMetrics.totalRevenue, prevMetrics.totalRevenue),
      bookingGrowth: this.calculateGrowth(currentMetrics.bookingCount, prevMetrics.bookingCount),
      serviceGrowth: this.calculateGrowth(currentMetrics.totalServiceRevenue, prevMetrics.totalServiceRevenue),
      roomGrowth: this.calculateGrowth(currentMetrics.totalRoomRevenue, prevMetrics.totalRoomRevenue),
      occupancyGrowth: this.calculateGrowth(currentMetrics.occupancyRate, prevMetrics.occupancyRate),
      adrGrowth: this.calculateGrowth(currentMetrics.adr, prevMetrics.adr),
      revParGrowth: this.calculateGrowth(currentMetrics.revPar, prevMetrics.revPar),
    };

    // 5. Revenue by Room Type
    const revenueByRoomType: Record<string, number> = {};
    currentBookings.forEach((b) => {
      b.rooms.forEach((br) => {
        const typeName = br.room?.roomType?.name || 'Khác';
        revenueByRoomType[typeName] = (revenueByRoomType[typeName] || 0) + Number(br.totalPrice);
      });
    });

    const roomTypeChartData = Object.entries(revenueByRoomType)
      .map(([name, value]) => ({
        name,
        value,
      }))
      .sort((a, b) => b.value - a.value);

    // 6. Revenue by Source (Breakdown)
    const revenueBySource: Record<string, number> = {};
    currentBookings.forEach((b) => {
      const source = b.bookingSource || 'Direct';
      revenueBySource[source] = (revenueBySource[source] || 0) + Number(b.totalAmount);
    });

    const sourceChartData = Object.entries(revenueBySource).map(([name, value]) => ({
      name,
      value,
    }));

    // 7. Performance Trend (Daily)
    const dateInterval = eachDayOfInterval({ start: startDate, end: endDate });
    const performanceTrend = dateInterval.map((date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayBookings = currentBookings.filter((b) => format(b.createdAt, 'yyyy-MM-dd') === dateStr);
      
      const revenue = dayBookings.reduce((sum, b) => sum + Number(b.totalAmount), 0);
      
      // Daily Occupancy (simplified: bookings created today vs total rooms)
      // Note: Professional occupancy would use stay dates, but for "performance trend" 
      // we often look at when revenue is booked or stayed. Here we use booking date for revenue trend.
      return { 
        date: dateStr, 
        revenue,
        bookings: dayBookings.length 
      };
    });

    return {
      overview: {
        ...currentMetrics,
        comparisons,
      },
      roomTypeChartData,
      sourceChartData,
      performanceTrend,
      period: {
        start: format(startDate, 'yyyy-MM-dd'),
        end: format(endDate, 'yyyy-MM-dd'),
        days: daysInPeriod
      }
    };
  }

  private async fetchBookingsData(start: Date, end: Date) {
    return this.prisma.booking.findMany({
      where: {
        status: { in: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'] },
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      select: {
        totalAmount: true,
        serviceCharge: true,
        subtotal: true,
        createdAt: true,
        bookingSource: true,
        numberOfNights: true,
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
  }

  private calculateHotelMetrics(bookings: any[], totalRooms: number, daysInPeriod: number, start: Date, end: Date) {
    const totalRevenue = bookings.reduce((sum, b) => sum + Number(b.totalAmount), 0);
    const totalServiceRevenue = bookings.reduce((sum, b) => sum + Number(b.serviceCharge), 0);
    const totalRoomRevenue = bookings.reduce((sum, b) => sum + Number(b.subtotal), 0);
    
    // Room Nights Sold in this period
    // (Simplified: using numberOfNights from bookings created in this period)
    const roomNightsSold = bookings.reduce((sum, b) => sum + b.numberOfNights, 0);
    const totalRoomNightsAvailable = totalRooms * daysInPeriod;

    const occupancyRate = totalRoomNightsAvailable > 0 
      ? parseFloat(((roomNightsSold / totalRoomNightsAvailable) * 100).toFixed(1)) 
      : 0;

    const adr = roomNightsSold > 0 
      ? Math.round(totalRoomRevenue / roomNightsSold) 
      : 0;

    const revPar = totalRoomNightsAvailable > 0 
      ? Math.round(totalRoomRevenue / totalRoomNightsAvailable) 
      : 0;

    return {
      totalRevenue,
      totalServiceRevenue,
      totalRoomRevenue,
      bookingCount: bookings.length,
      roomNightsSold,
      occupancyRate,
      adr,
      revPar
    };
  }

  private calculateGrowth(current: number, previous: number) {
    if (previous === 0) return current > 0 ? 100 : 0;
    return parseFloat((((current - previous) / previous) * 100).toFixed(1));
  }
}

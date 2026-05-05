import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdatePriceDto, BulkUpdatePriceDto } from './dto/price-calendar.dto';
import { startOfDay } from 'date-fns';

@Injectable()
export class PriceCalendarService {
  constructor(private prisma: PrismaService) {}

  async getPrices(roomTypeId: string, startDate: Date, endDate: Date) {
    return this.prisma.priceCalendar.findMany({
      where: {
        roomTypeId,
        date: {
          gte: new Date(Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())),
          lte: new Date(Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59)),
        },
      },
      orderBy: { date: 'asc' },
    });
  }

  async updatePrice(dto: UpdatePriceDto) {
    const { roomTypeId, date, price, reason, note } = dto;
    const d = new Date(date);
    const targetDate = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));

    return this.prisma.priceCalendar.upsert({
      where: {
        roomTypeId_date: {
          roomTypeId,
          date: targetDate,
        },
      },
      update: { price, reason, note },
      create: {
        roomTypeId,
        date: targetDate,
        price,
        reason,
        note,
      },
    });
  }

  async bulkUpdatePrice(dto: BulkUpdatePriceDto) {
    const { roomTypeId, startDate, endDate, price, reason } = dto;
    const start = startOfDay(new Date(startDate));
    const end = startOfDay(new Date(endDate));

    const dates: Date[] = [];
    let current = new Date(start);
    while (current <= end) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return this.prisma.$transaction(
      dates.map((date) =>
        this.prisma.priceCalendar.upsert({
          where: {
            roomTypeId_date: {
              roomTypeId,
              date,
            },
          },
          update: { price, reason },
          create: {
            roomTypeId,
            date,
            price,
            reason,
          },
        }),
      ),
    );
  }

  async deletePrice(roomTypeId: string, date: string) {
    const d = new Date(date);
    const targetDate = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    return this.prisma.priceCalendar.delete({
      where: {
        roomTypeId_date: {
          roomTypeId,
          date: targetDate,
        },
      },
    });
  }

  async bulkDelete(roomTypeId: string, startDate: string, endDate: string) {
    return this.prisma.priceCalendar.deleteMany({
      where: {
        roomTypeId,
        date: {
          gte: startOfDay(new Date(startDate)),
          lte: startOfDay(new Date(endDate)),
        },
      },
    });
  }
}

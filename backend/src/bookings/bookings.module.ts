import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { BookingsCleanupService } from './bookings-cleanup.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RoomHoldsModule } from 'src/room-holds/room-hold.module';
import { NotificationsModule } from 'src/notifications/notifications.module';

@Module({
  imports: [PrismaModule, RoomHoldsModule, NotificationsModule],
  controllers: [BookingsController],
  providers: [BookingsService, BookingsCleanupService],
  exports: [BookingsService],
})
export class BookingsModule { }

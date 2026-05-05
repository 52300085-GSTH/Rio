import { Module } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { RoomTypesService } from './room-types.service';
import { RoomTypesController } from './room-types.controller';
import { PriceCalendarService } from './price-calendar.service';
import { PriceCalendarController } from './price-calendar.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [RoomsController, RoomTypesController, PriceCalendarController],
  providers: [RoomsService, RoomTypesService, PriceCalendarService],
  exports: [RoomsService, RoomTypesService, PriceCalendarService],
})
export class RoomsModule { }

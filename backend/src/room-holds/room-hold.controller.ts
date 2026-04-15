import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { RoomHoldsService } from './room-hold.service';

@Controller('room-holds')
export class RoomHoldsController {
  constructor(private readonly service: RoomHoldsService) {}

  // ✅ Tạo hold
  @Post()
  async create(
    @Body('userId') userId: string,
    @Body('roomId') roomId: string,
    @Body('checkInDate') checkInDate?: string,
    @Body('checkOutDate') checkOutDate?: string,
  ) {
    if (!roomId || !userId) {
      throw new BadRequestException('userId and roomId are required');
    }

    if (!checkInDate || !checkOutDate) {
      throw new BadRequestException('checkInDate and checkOutDate are required');
    }

    return this.service.createHold(
      String(userId),
      roomId,
      new Date(checkInDate),
      new Date(checkOutDate),
    );
  }

  // ✅ Check availability theo room + date
  @Get('rooms/:id/availability')
  async getAvailability(
    @Param('id') roomId: string,
    @Query('date') date: string,
  ) {
    if (!date) {
      throw new BadRequestException('date is required (YYYY-MM-DD)');
    }

    return this.service.getAvailability(roomId, date);
  }
  @Post('room-status')
  getRoomStatus(@Body() body: any) {
  const { checkInDate, checkOutDate } = body;
  return this.service.getRoomStatus(
    new Date(checkInDate),
    new Date(checkOutDate),
  );
}
}
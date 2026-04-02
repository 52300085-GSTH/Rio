import {
  Controller,
  Post,
  Body,
  ParseIntPipe,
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
    @Body('userId', ParseIntPipe) userId: number,
    @Body('roomId') roomId: string,
  ) {
    if (!roomId) {
      throw new BadRequestException('roomId is required');
    }

    return this.service.createHold(String(userId), roomId);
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
}
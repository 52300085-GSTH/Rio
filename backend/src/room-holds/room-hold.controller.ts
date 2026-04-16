import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  Query,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { RoomHoldsService } from './room-hold.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { Roles } from 'src/auth/decorators/roles.decorator';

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

  @Get('admin/dashboard-stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  getAdminDashboardStats() {
    return this.service.getAdminDashboardStats();
  }

  @Post('admin/rooms/:id/force-unlock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  forceUnlockRoom(@Param('id') roomId: string) {
    return this.service.forceUnlockRoom(roomId);
  }
}
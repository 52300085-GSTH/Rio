import { Controller, Get, Query, UseGuards, Patch, Param, Req } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
export class NotificationsController {
  constructor(private prisma: PrismaService) {}

  @Get('admin')
  @Roles('ADMIN')
  async getAdminNotifications(@Req() req, @Query('limit') limit = 10) {
    return this.prisma.notification.findMany({
      where: {
        userId: req.user.id,
        type: { in: ['NEW_REGISTRATION', 'NEW_BOOKING'] },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: Number(limit),
    });
  }

  @Get('admin/unread-count')
  @Roles('ADMIN')
  async getUnreadCount(@Req() req) {
    const count = await this.prisma.notification.count({
      where: {
        userId: req.user.id,
        type: { in: ['NEW_REGISTRATION', 'NEW_BOOKING'] },
        isRead: false,
      },
    });
    return { count };
  }

  @Patch(':id/read')
  async markAsRead(@Param('id') id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }
}

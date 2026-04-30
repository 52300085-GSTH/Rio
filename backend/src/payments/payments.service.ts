import { Injectable } from '@nestjs/common';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  async mockConfirm(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        rooms: {
          include: {
            room: true,
          },
        },
      },
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    // 1. Update booking status
    const updatedBooking = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CONFIRMED' },
    });

    // 2. Update room status to OCCUPIED
    const roomIds = booking.rooms.map((br) => br.roomId);
    await this.prisma.room.updateMany({
      where: { id: { in: roomIds } },
      data: { status: 'OCCUPIED' },
    });

    // 3. Expire any active holds for these rooms by this user
    await this.prisma.roomHold.updateMany({
      where: {
        roomId: { in: roomIds },
        userId: booking.userId,
        status: 'ACTIVE',
      },
      data: { status: 'EXPIRED' },
    });

    // 4. Create payment record
    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: booking.totalAmount,
        method: 'BANK_TRANSFER', // Giả lập chuyển khoản ngân hàng cho QR
        status: 'COMPLETED',
        transactionId: `MOCK_QR_${Date.now()}`,
      },
    });

    // 5. Send email notification
    try {
      await this.notificationsService.sendBookingConfirmation(updatedBooking);
    } catch (error) {
      console.error('Failed to send email confirmation:', error);
      // Don't fail the whole process if email fails
    }

    return { message: 'Thanh toán demo thành công!', booking: updatedBooking };
  }

  create(createPaymentDto: CreatePaymentDto) {
    return 'This action adds a new payment';
  }

  findAll() {
    return `This action returns all payments`;
  }

  findOne(id: number) {
    return `This action returns a #${id} payment`;
  }

  update(id: number, updatePaymentDto: UpdatePaymentDto) {
    return `This action updates a #${id} payment`;
  }

  remove(id: number) {
    return `This action removes a #${id} payment`;
  }
}

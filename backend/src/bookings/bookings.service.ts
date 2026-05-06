import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateBookingDto,
  UpdateBookingDto,
  UpdateBookingStatusDto,
  CancelBookingDto,
  CheckAvailabilityDto,
  QueryBookingsDto,
} from './dto/booking.dto';
import { differenceInDays, startOfDay } from 'date-fns';
import { RoomHoldsService } from '../room-holds/room-hold.service';
@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService, private roomHoldsService: RoomHoldsService) { }

  /**
   * Check room availability for given dates
   */
  async checkAvailability(dto: CheckAvailabilityDto) {
    const { roomTypeId } = dto;
    const checkInRaw = dto.checkInDate || (dto as any).checkIn;
    const checkOutRaw = dto.checkOutDate || (dto as any).checkOut;
    const numberOfRooms = dto.numberOfRooms || 1;

    if (!checkInRaw || !checkOutRaw) {
      throw new BadRequestException('Thiếu thông tin ngày nhận/trả phòng');
    }

    const start = startOfDay(new Date(checkInRaw));
    const end = startOfDay(new Date(checkOutRaw));

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Định dạng ngày tháng không hợp lệ');
    }

    if (end <= start) {
      throw new BadRequestException('Ngày trả phòng phải sau ngày nhận phòng');
    }

    const allRooms = await this.prisma.room.findMany({
      where: {
        typeId: roomTypeId,
        status: { notIn: ['MAINTENANCE', 'OUT_OF_ORDER'] },
      },
      include: { roomType: true },
    });

    const bookedRooms = await this.prisma.bookingRoom.findMany({
      where: {
        booking: {
          status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
          AND: [
            { checkInDate: { lt: end } },
            { checkOutDate: { gt: start } },
          ],
        },
      },
      select: { roomId: true },
    });

    const heldRooms = await this.prisma.roomHold.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { gt: new Date() },
      },
      select: { roomId: true },
    });

    const unavailableRoomIds = new Set([
      ...bookedRooms.map((br) => br.roomId),
      ...heldRooms.map((hr) => hr.roomId),
    ]);

    const availableRooms = allRooms.filter((room) => !unavailableRoomIds.has(room.id));

    return {
      available: availableRooms.length >= numberOfRooms,
      totalAvailable: availableRooms.length,
      availableRooms,
      requested: numberOfRooms,
    };
  }

  /**
   * Calculate booking price
   */
  async calculatePrice(
    roomIds: string[],
    checkInDate: Date,
    checkOutDate: Date,
    promotionCode?: string,
    tx?: any,
  ) {
    const prisma = tx || this.prisma;
    const start = startOfDay(new Date(checkInDate));
    const end = startOfDay(new Date(checkOutDate));
    const numberOfNights = differenceInDays(end, start);

  if (numberOfNights <= 0) {
    throw new BadRequestException('Số đêm phải lớn hơn 0');
  }

  let subtotal = 0;
  const roomPrices: Array<{
    roomId: string;
    pricePerNight: number;
    nights: number;
    total: number;
  }> = [];

    // Calculate price for each room
    for (const roomId of roomIds) {
      const room = await prisma.room.findUnique({
        where: { id: roomId },
        include: { roomType: true },
      });

      if (!room) {
        throw new NotFoundException(`Không tìm thấy phòng ${roomId}`);
      }

      let roomTotal = 0;

      // Iterate through each night of the stay
      for (let i = 0; i < numberOfNights; i++) {
        const currentDate = new Date(start);
        currentDate.setDate(currentDate.getDate() + i);
        const standardizedDate = startOfDay(currentDate);

        // Check for specific price in PriceCalendar
        const calendarPrice = await prisma.priceCalendar.findFirst({
          where: {
            roomTypeId: room.typeId,
            date: standardizedDate,
          },
        });

        const nightPrice = calendarPrice
          ? Number(calendarPrice.price)
          : Number(room.roomType.basePrice);

        roomTotal += nightPrice;
      }

      roomPrices.push({
        roomId,
        pricePerNight: roomTotal / numberOfNights,
        nights: numberOfNights,
        total: roomTotal,
      });

      subtotal += roomTotal;
    }

    // Apply promotion if provided
    let discountAmount = 0;
    if (promotionCode) {
      const promotion = await prisma.promotion.findUnique({
        where: { code: promotionCode },
      });

    if (promotion) {
      const now = new Date();
      if (
        promotion.startDate <= now &&
        promotion.endDate >= now &&
        promotion.isActive
      ) {
        const discountValue = Number(promotion.discountValue);
        if (promotion.discountType === 'PERCENTAGE') {
          discountAmount = (subtotal * discountValue) / 100;
        } else {
          discountAmount = discountValue;
        }
      }
    }
  }

  // Calculate taxes and charges (10% tax, 5% service charge)
  const taxRate = 0.1;
  const serviceChargeRate = 0.05;

  const subtotalAfterDiscount = subtotal - discountAmount;
  const taxAmount = subtotalAfterDiscount * taxRate;
  const serviceCharge = subtotalAfterDiscount * serviceChargeRate;
  const totalAmount = subtotalAfterDiscount + taxAmount + serviceCharge;

  return {
    subtotal,
    discountAmount,
    taxAmount,
    serviceCharge,
    totalAmount,
    numberOfNights,
    roomPrices,
  };
}

  /**
   * Create a new booking
   */
  async create(createBookingDto: CreateBookingDto) {
  const {
    userId,
    roomTypeId,
    numberOfRooms = 1,
    roomIds: providedRoomIds,
    checkInDate,
    checkOutDate,
    guestName,
    guestEmail,
    guestPhone,
    guestIdNumber,
    numberOfGuests,
    specialRequests,
    promotionCode,
    bookingSource,
    status: providedStatus,
  } = createBookingDto;

  const actualNumberOfRooms = (providedRoomIds && providedRoomIds.length > 0) 
    ? providedRoomIds.length 
    : numberOfRooms;

  // ========================
  // 1. VALIDATE DATE
  // ========================
  if (checkOutDate <= checkInDate) {
    throw new BadRequestException('Ngày trả phòng phải sau ngày nhận phòng');
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (checkInDate < today) {
    throw new BadRequestException(
      'Ngày nhận phòng không được là ngày trong quá khứ',
    );
  }

  // ========================
  // 2. CHECK USER
  // ========================
  const user = await this.prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundException('Không tìm thấy người dùng');
  }

  // ========================
  // 3. TRANSACTION CORE
  // ========================
  return this.prisma.$transaction(async (tx) => {
    // ========================
    // 4. TÌM PHÒNG TRỐNG (CANDIDATES)
    // ========================
    let potentialRoomIds = providedRoomIds || [];

    if (potentialRoomIds.length === 0 && roomTypeId) {
      const roomsOfType = await tx.room.findMany({
        where: { typeId: roomTypeId, status: { notIn: ['MAINTENANCE', 'OUT_OF_ORDER'] } },
        select: { id: true }
      });
      potentialRoomIds = roomsOfType.map(r => r.id);
    }

    if (potentialRoomIds.length === 0) {
      throw new BadRequestException('Không tìm thấy phòng phù hợp');
    }

    // Lọc ra các phòng thực sự trống (chưa có Lock) để giảm bớt số lượng phòng cần Lock
    const availableCandidateIds: string[] = [];
    for (const rid of potentialRoomIds) {
      const hold = await tx.roomHold.findFirst({
        where: { roomId: rid, status: 'ACTIVE', expiresAt: { gt: new Date() } }
      });
      if (hold && String(hold.userId) !== String(userId)) continue;

      const conflict = await tx.bookingRoom.findFirst({
        where: {
          roomId: rid,
          booking: {
            status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
            AND: [
              { checkInDate: { lt: startOfDay(checkOutDate) } },
              { checkOutDate: { gt: startOfDay(checkInDate) } },
            ],
          },
        }
      });
      if (!conflict) availableCandidateIds.push(rid);
    }

    // Chỉ lấy số lượng cần thiết + một vài phòng dự phòng để Lock
    const roomsToLock = availableCandidateIds.slice(0, actualNumberOfRooms + 2);

    if (roomsToLock.length < actualNumberOfRooms) {
      throw new ConflictException('Hiện không còn đủ phòng trống cho khoảng thời gian này');
    }

    // KHÓA các phòng đã chọn
    for (const rid of roomsToLock) {
      await tx.$executeRaw`SELECT * FROM rooms WHERE id = ${rid} FOR UPDATE`;
    }

    // Kiểm tra lại tính khả dụng sau khi đã có Lock (Double check)
    const finalAvailableRoomIds: string[] = [];
    for (const rid of roomsToLock) {
      const hold = await tx.roomHold.findFirst({
        where: { roomId: rid, status: 'ACTIVE', expiresAt: { gt: new Date() } }
      });
      if (hold && String(hold.userId) !== String(userId)) continue;

      const conflict = await tx.bookingRoom.findFirst({
        where: {
          roomId: rid,
          booking: {
            status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
            AND: [
              { checkInDate: { lt: startOfDay(checkOutDate) } },
              { checkOutDate: { gt: startOfDay(checkInDate) } },
            ],
          },
        }
      });
      if (!conflict) finalAvailableRoomIds.push(rid);
    }

    const selectedRoomIds = finalAvailableRoomIds.slice(0, actualNumberOfRooms);
    if (selectedRoomIds.length < actualNumberOfRooms) {
      throw new ConflictException('Phòng đã bị người khác đặt ngay trước đó, vui lòng thử lại');
    }

    // ========================
    // 5. TẠO/CẬP NHẬT GIỮ PHÒNG
    // ========================
    for (const roomId of selectedRoomIds) {
      const existingHold = await tx.roomHold.findFirst({
        where: { roomId, userId: String(userId), status: 'ACTIVE' }
      });

      if (existingHold) {
        await tx.roomHold.update({
          where: { id: existingHold.id },
          data: { expiresAt: new Date(Date.now() + 15 * 60 * 1000) }
        });
      } else {
        await tx.roomHold.create({
          data: {
            userId: String(userId),
            roomId,
            status: 'ACTIVE',
            expiresAt: new Date(Date.now() + 15 * 60 * 1000),
          }
        });
      }
    }

    // Gán lại roomIds để dùng cho các bước tiếp theo (tính giá, tạo đơn)
    const finalRoomIds = selectedRoomIds;

    // ========================
    // 7. CALCULATE PRICE
    // ========================
    const pricing = await this.calculatePrice(
      finalRoomIds,
      checkInDate,
      checkOutDate,
      promotionCode,
      tx,
    );

    // ========================
    // 8. GENERATE BOOKING CODE
    // ========================
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const count = await tx.booking.count({
      where: {
        bookingCode: {
          startsWith: `BK${dateStr}`,
        },
      },
    });

    const bookingCode = `BK${dateStr}${String(count + 1).padStart(3, '0')}`;

    // ========================
    // 9. CREATE BOOKING
    // ========================
    const booking = await tx.booking.create({
      data: {
        bookingCode,
        userId: String(userId),
        guestName,
        guestEmail,
        guestPhone,
        guestIdNumber,
        checkInDate,
        checkOutDate,
        numberOfGuests,
        numberOfNights: pricing.numberOfNights,
        subtotal: pricing.subtotal,
        taxAmount: pricing.taxAmount,
        serviceCharge: pricing.serviceCharge,
        discountAmount: pricing.discountAmount,
        totalAmount: pricing.totalAmount,
        paidAmount: 0,
        status: providedStatus || 'PENDING',
        specialRequests,
        bookingSource,
      },
    });

    // ========================
    // 10. CREATE BOOKING ROOMS & UPDATE ROOM STATUS
    // ========================
    for (const rp of pricing.roomPrices) {
      await tx.bookingRoom.create({
        data: {
          bookingId: booking.id,
          roomId: rp.roomId,
          pricePerNight: rp.pricePerNight,
          numberOfNights: rp.nights,
          totalPrice: rp.total,
        },
      });

      // Nếu là Check-in trực tiếp, đổi trạng thái phòng sang OCCUPIED
      if (providedStatus === 'CHECKED_IN') {
        await tx.room.update({
          where: { id: rp.roomId },
          data: { status: 'OCCUPIED' }
        });
      }
    }

    // Nếu Check-in trực tiếp, ghi nhận thời gian Check-in
    if (providedStatus === 'CHECKED_IN') {
      await tx.booking.update({
        where: { id: booking.id },
        data: { checkInTime: new Date() }
      });
    }

    // 11. CẬP NHẬT TRẠNG THÁI PHÒNG NẾU CHECKED_IN NGAY
    // ========================
    if (providedStatus === 'CHECKED_IN') {
      await tx.room.updateMany({
        where: { id: { in: finalRoomIds } },
        data: { status: 'OCCUPIED' },
      });

      // Expire holds if any
      await tx.roomHold.updateMany({
        where: { roomId: { in: finalRoomIds }, userId: String(userId) },
        data: { status: 'EXPIRED' }
      });
    }

    // ========================
    // 11. GIỮ PHÒNG (KHÔNG CHUYỂN THÀNH OCCUPIED NẾU CHƯA CHECKIN)
    // ========================
    // Không set room.status = 'OCCUPIED' ngay lúc này
    // Không chuyển roomHold sang EXPIRED.
    // Thay vào đó, roomHold vẫn là ACTIVE để block người khác trong vòng 15 phút.

    // ========================
    // 13. RETURN FULL BOOKING
    // ========================
    const finalBooking = await tx.booking.findUnique({
      where: { id: booking.id },
      include: {
        user: true,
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

    // Create notifications for all admins
    try {
      const admins = await tx.user.findMany({
        where: { role: { name: 'ADMIN' } },
        select: { id: true },
      });

      if (admins.length > 0) {
        await tx.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: 'NEW_BOOKING',
            title: 'Đơn đặt phòng mới',
            message: `Khách hàng ${booking.guestName} vừa đặt phòng (${booking.bookingCode}). Tổng tiền: ${Number(booking.totalAmount).toLocaleString('vi-VN')} VND.`,
            actionUrl: `/admin/bookings/${booking.id}`,
          })),
        });
      }
    } catch (err) {
      console.error('Failed to create booking notifications:', err);
    }

    return finalBooking;
  });
}

  async holdRooms(userId: string, roomIds: string[]) {
    return this.prisma.$transaction(async (tx) => {
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 phút

      // Check xem phòng có đang bị hold không
      const existingHolds = await tx.roomHold.findMany({
        where: {
          roomId: { in: roomIds },
          expiresAt: { gt: new Date() },
          status: 'ACTIVE',
        },
      });

      if (existingHolds.length > 0) {
        throw new ConflictException('Một số phòng đang được người khác giữ');
      }

      // Tạo hold
      await tx.roomHold.createMany({
        data: roomIds.map((roomId) => ({
          roomId,
          userId: String(userId),
          expiresAt,
          status: 'ACTIVE',
        })),
      });

      return { message: 'Đã giữ phòng trong 15 phút' };
    });
  }
  /**
   * Find all bookings with filters
   */
  async findAll(query: QueryBookingsDto) {
  const {
    status,
    userId,
    checkInDate,
    checkOutDate,
    page = 1,
    limit = 20,
  } = query;

  // Ensure page and limit are numbers
  const pageNum = Number(page);
  const limitNum = Number(limit);

  const where: any = {};

  if (status) {
    where.status = status;
  }

  if (userId) {
    where.userId = userId;
  }

  if (checkInDate) {
    where.checkInDate = { gte: checkInDate };
  }

  if (checkOutDate) {
    where.checkOutDate = { lte: checkOutDate };
  }

  const [bookings, total] = await Promise.all([
    this.prisma.booking.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
          },
        },
        rooms: {
          include: {
            room: {
              include: {
                roomType: true,
              },
            },
          },
        },
        serviceBookings: {
          include: {
            service: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    this.prisma.booking.count({ where }),
  ]);


  return {
    data: bookings,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
}


  /**
   * Find one booking by ID
   */
  async findOne(id: string) {
  const booking = await this.prisma.booking.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
        },
      },
      rooms: {
        include: {
          room: {
            include: {
              roomType: true,
            },
          },
        },
      },
      payments: true,
      review: true,
      serviceBookings: {
        include: {
          service: true,
        },
      },
    },
  });

  if (!booking) {
    throw new NotFoundException('Không tìm thấy đặt phòng');
  }

  return booking;
}

  /**
   * Update booking (only for PENDING bookings)
   */
  async update(id: string, updateBookingDto: UpdateBookingDto) {
  const booking = await this.findOne(id);

  if (booking.status !== 'PENDING') {
    throw new BadRequestException(
      'Chỉ có thể cập nhật đặt phòng ở trạng thái PENDING',
    );
  }

  // If dates are changed, need to re-check availability and recalculate price
  if (updateBookingDto.checkInDate || updateBookingDto.checkOutDate) {
    const newCheckIn = updateBookingDto.checkInDate || booking.checkInDate;
    const newCheckOut = updateBookingDto.checkOutDate || booking.checkOutDate;

    // Re-check availability
    const roomIds = booking.rooms.map((br) => br.roomId);

    for (const roomId of roomIds) {
      const conflictingBookings = await this.prisma.bookingRoom.findFirst({
        where: {
          roomId,
          bookingId: { not: id }, // Exclude current booking
          booking: {
            status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
            OR: [
              {
                AND: [
                  { checkInDate: { lt: newCheckOut } },
                  { checkOutDate: { gt: newCheckIn } },
                ],
              },
            ],
          },
        },
      });

      if (conflictingBookings) {
        throw new ConflictException(
          'Phòng đã được đặt trong khoảng thời gian mới',
        );
      }
    }

    // Recalculate pricing
    const pricing = await this.calculatePrice(
      roomIds,
      newCheckIn,
      newCheckOut,
    );

    return this.prisma.booking.update({
      where: { id },
      data: {
        ...updateBookingDto,
        numberOfNights: pricing.numberOfNights,
        subtotal: pricing.subtotal,
        taxAmount: pricing.taxAmount,
        serviceCharge: pricing.serviceCharge,
        totalAmount: pricing.totalAmount,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
          },
        },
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

  // Simple update without date changes
  return this.prisma.booking.update({
    where: { id },
    data: updateBookingDto,
    include: {
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
        },
      },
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

  /**
   * Update booking status (admin/receptionist only)
   */
  async updateStatus(id: string, dto: UpdateBookingStatusDto) {
  const booking = await this.findOne(id);
  const { status, staffNotes } = dto;

  // Validate status transitions
  const validTransitions: Record<string, string[]> = {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['CHECKED_IN', 'CANCELLED'],
    CHECKED_IN: ['CHECKED_OUT'],
    CHECKED_OUT: [],
    CANCELLED: [],
    NO_SHOW: [],
  };

  if (!validTransitions[booking.status].includes(status)) {
    throw new BadRequestException(
      `Không thể chuyển từ ${booking.status} sang ${status}`,
    );
  }

  return this.prisma.$transaction(async (tx) => {
    const updateData: any = {
      status,
      staffNotes,
    };

    // Handle status-specific logic
    const roomIds = booking.rooms.map((br) => br.roomId);

    if (status === 'CHECKED_IN') {
      updateData.checkInTime = new Date();
      
      // Update rooms to OCCUPIED
      await tx.room.updateMany({
        where: { id: { in: roomIds } },
        data: { status: 'OCCUPIED' },
      });
    }

    if (status === 'CHECKED_OUT') {
      updateData.checkOutTime = new Date();

      // 1. Tính tổng tiền dịch vụ phát sinh (tất cả dịch vụ không bị hủy)
      const serviceBookings = await tx.serviceBooking.findMany({
        where: { 
          bookingId: id,
          isChargedToRoom: true,
          status: { not: 'CANCELLED' }
        }
      });

      const totalExtraServiceCharge = serviceBookings.reduce((sum, sb) => {
        return sum + Number(sb.totalPrice);
      }, 0);

      // 2. Tính lại phí dịch vụ mặc định (5% trên tiền phòng - Room Service Charge)
      const roomServiceCharge = Number(booking.subtotal) * 0.05;

      // 3. Cập nhật tiền dịch vụ (tổng cả 2 loại) và tính lại tổng tiền
      const finalServiceCharge = roomServiceCharge + totalExtraServiceCharge;
      
      updateData.serviceCharge = finalServiceCharge;
      updateData.totalAmount = Number(booking.subtotal) + 
                               Number(booking.taxAmount) + 
                               finalServiceCharge - 
                               Number(booking.discountAmount);

      // 4. Đánh dấu tất cả dịch vụ là COMPLETED nếu chưa xong
      await tx.serviceBooking.updateMany({
        where: {
          bookingId: id,
          status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] }
        },
        data: { 
          status: 'COMPLETED',
          completedAt: new Date(),
          chargedAt: new Date()
        }
      });

      // 3. Giải phóng phòng -> CLEANING
      await tx.room.updateMany({
        where: { id: { in: roomIds } },
        data: { status: 'CLEANING' },
      });
    }

    if (status === 'CANCELLED') {
      updateData.cancelledAt = new Date();

      // Update rooms back to AVAILABLE (if they were not occupied)
      await tx.room.updateMany({
        where: { 
          id: { in: roomIds },
          status: { not: 'OCCUPIED' } // Only free up if not actually occupied
        },
        data: { status: 'AVAILABLE' },
      });
    }

    return tx.booking.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
          },
        },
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
  });
}

  /**
   * Cancel booking (user or admin)
   */
  async cancel(id: string, userId: string, dto: CancelBookingDto) {
  const booking = await this.findOne(id);

  // Check if user owns this booking or is admin
  if (booking.userId !== userId) {
    // Should check if user is admin here
    throw new ForbiddenException('Bạn không có quyền hủy đặt phòng này');
  }

  // Check if booking can be cancelled
  if (!['PENDING', 'CONFIRMED'].includes(booking.status)) {
    throw new BadRequestException(
      'Chỉ có thể hủy đặt phòng ở trạng thái PENDING hoặc CONFIRMED',
    );
  }

  return this.prisma.$transaction(async (tx) => {
    // Cancel all pending/confirmed service bookings when room booking cancelled
    const serviceBookings = await tx.serviceBooking.findMany({
      where: {
        bookingId: id,
        status: { in: ['PENDING', 'CONFIRMED'] },
      },
    });

    // Cancel each service booking
    for (const sb of serviceBookings) {
      await tx.serviceBooking.update({
        where: { id: sb.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason: 'Room booking cancelled',
        },
      });
    }

    // Reset service charge on booking
    await tx.booking.update({
      where: { id },
      data: { serviceCharge: 0 },
    });

    // Update booking status
    const updatedBooking = await tx.booking.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelledBy: userId,
        cancelReason: dto.cancelReason,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
          },
        },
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

    // Update rooms back to AVAILABLE
    const roomIds = booking.rooms.map((br) => br.roomId);
    await tx.room.updateMany({
      where: { id: { in: roomIds } },
      data: { status: 'AVAILABLE' },
    });

    // Release any active hold so others can book immediately
    await tx.roomHold.updateMany({
      where: {
        roomId: { in: roomIds },
        userId: booking.userId,
        status: 'ACTIVE',
      },
      data: { status: 'EXPIRED' },
    });

    return updatedBooking;
  });
}

  /**
   * Get booking with service charges for checkout (Live breakdown)
   */
  async getBookingForCheckout(id: string) {
    const booking = await this.findOne(id);

    // Get all service bookings that are charged to room and not cancelled
    const serviceBookings = await this.prisma.serviceBooking.findMany({
      where: {
        bookingId: id,
        status: { not: 'CANCELLED' },
        isChargedToRoom: true,
      },
      include: {
        service: {
          select: {
            id: true,
            name: true,
            category: true,
            pricingType: true,
            basePrice: true,
          },
        },
      },
    });

    // Calculate extra services total
    const extraServicesTotal = serviceBookings.reduce((sum, sb) => {
      return sum + Number(sb.totalPrice);
    }, 0);

    // Base room service charge (usually 5%)
    const roomServiceCharge = Number(booking.subtotal) * 0.05;

    // If already checked out, the server has already merged them into serviceCharge
    // If not, we calculate the "potential" total service charge
    const isCheckedOut = booking.status === 'CHECKED_OUT';
    const currentServiceCharge = isCheckedOut
      ? Number(booking.serviceCharge)
      : roomServiceCharge + extraServicesTotal;

    const currentTotalAmount = isCheckedOut
      ? Number(booking.totalAmount)
      : Number(booking.subtotal) +
        Number(booking.taxAmount) +
        currentServiceCharge -
        Number(booking.discountAmount);

    return {
      ...booking,
      serviceBookings,
      breakdown: {
        roomCharges: Number(booking.subtotal),
        baseServiceCharge: roomServiceCharge,
        extraServiceCharges: extraServicesTotal,
        totalServiceCharge: currentServiceCharge,
        taxAmount: Number(booking.taxAmount),
        discountAmount: Number(booking.discountAmount),
        totalAmount: currentTotalAmount,
        paidAmount: Number(booking.paidAmount),
        balanceDue: currentTotalAmount - Number(booking.paidAmount),
      },
    };
  }

  /**
   * Remove/delete booking (hard delete - admin only)
   */
  async remove(id: string) {
  const booking = await this.findOne(id);

  return this.prisma.booking.delete({
    where: { id },
  });
}
  /**
   * Get room map for Admin (Real-time occupancy)
   */
  async getRoomMap() {
  const rooms = await this.prisma.room.findMany({
    include: { roomType: true },
    orderBy: { roomNumber: 'asc' },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const activeBookings = await this.prisma.bookingRoom.findMany({
    where: {
      booking: {
        status: { in: ['CONFIRMED', 'CHECKED_IN', 'PENDING'] },
        checkInDate: { lte: today },
        checkOutDate: { gt: today },
      },
    },
    include: {
      booking: {
        include: { user: true },
      },
    },
  });

  return rooms.map((room) => {
    const activeBooking = activeBookings.find((b) => b.roomId === room.id);
    return {
      ...room,
      currentBooking: activeBooking
        ? {
          id: activeBooking.booking.id,
          bookingCode: activeBooking.booking.bookingCode,
          guestName: activeBooking.booking.guestName,
          status: activeBooking.booking.status,
          checkInDate: activeBooking.booking.checkInDate,
          checkOutDate: activeBooking.booking.checkOutDate,
        }
        : null,
    };
  });
}

  /**
   * Get dashboard stats for Admin
   */
  async getStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const totalBookingsToday = await this.prisma.booking.count({
    where: {
      createdAt: { gte: today },
    },
  });

  const activeGuests = await this.prisma.booking.aggregate({
    where: {
      status: 'CHECKED_IN',
    },
    _sum: {
      numberOfGuests: true,
    },
  });

  const roomsByStatus = await this.prisma.room.groupBy({
    by: ['status'],
    _count: true,
  });

  const totalRevenue = await this.prisma.booking.aggregate({
    where: {
      status: { in: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'] },
    },
    _sum: {
      totalAmount: true,
    },
  });

  return {
    todayBookings: totalBookingsToday,
    activeGuests: activeGuests._sum.numberOfGuests || 0,
    roomStats: roomsByStatus,
    totalRevenue: totalRevenue._sum.totalAmount || 0,
  };
}
}

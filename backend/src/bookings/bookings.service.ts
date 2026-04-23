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
import { differenceInDays } from 'date-fns';
import { RoomHoldsService } from '../room-holds/room-hold.service';
import { NotificationsService } from '../notifications/notifications.service';
import { check } from 'zod';
import { RoomStatus, BookingStatus } from '@prisma/client';
@Injectable()
export class BookingsService {
  constructor(
    private prisma: PrismaService,
    private roomHoldsService: RoomHoldsService,
    private notificationsService: NotificationsService,
  ) { }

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

    const start = new Date(checkInRaw);
    const end = new Date(checkOutRaw);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException('Định dạng ngày tháng không hợp lệ');
    }

    if (end <= start) {
      throw new BadRequestException('Ngày trả phòng phải sau ngày nhận phòng');
    }

    // ========================
    // 1. LẤY TẤT CẢ PHÒNG (trừ phòng bảo trì/hỏng)
    // ========================
    // Không lọc theo status HOLDING/BOOKED/OCCUPIED vì phòng có thể đang
    // bận cho ngày KHÁC nhưng vẫn trống cho ngày được yêu cầu.
    const where: any = {
      status: {
        notIn: [RoomStatus.MAINTENANCE, RoomStatus.OUT_OF_ORDER],
      },
    };

    if (roomTypeId) where.typeId = roomTypeId;

    let allRooms = await this.prisma.room.findMany({
      where,
      include: { roomType: true },
    });

    // ========================
    // 2. (Room.status LOCKED không còn được sử dụng cho holds)
    // Việc lọc phòng đang bị giữ bởi người khác được xử lý ở bước 3b
    // thông qua bảng RoomHold với kiểm tra trùng ngày.
    // ========================

    // ========================
    // 3. KIỂM TRA TRÙNG NGÀY (nguồn sự thật duy nhất)
    // ========================
    const now = new Date();
    const [bookedRooms, heldRooms] = await Promise.all([
      // 3a. Booking đã xác nhận, đang check-in, hoặc đang chờ thanh toán (còn hạn)
      this.prisma.bookingRoom.findMany({
        where: {
          booking: {
            OR: [
              { status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN] } },
              {
                status: BookingStatus.PENDING,
                expiresAt: { gt: now },
              },
            ],
            AND: [
              { checkInDate: { lt: end } },
              { checkOutDate: { gt: start } },
            ],
          },
        },
        select: { roomId: true },
      }),
      // 3b. Hold tạm thời (đang chọn phòng) của người khác
      this.prisma.roomHold.findMany({
        where: {
          status: 'ACTIVE',
          expiresAt: { gt: now },
          userId: dto.userId ? { not: dto.userId } : undefined,
          AND: [
            {
              checkInDate: { lt: end },
              checkOutDate: { gt: start },
            },
          ],
        },
        select: { roomId: true },
      }),
    ]);

    const unavailableRoomIds = new Set([
      ...bookedRooms.map((br) => br.roomId),
      ...heldRooms.map((hr) => hr.roomId),
    ]);

    // ========================
    // 4. KẾT QUẢ: phòng khả dụng = tất cả phòng - phòng trùng ngày
    // ========================
    const availableRooms = allRooms.filter((room) => !unavailableRoomIds.has(room.id));

    return {
      available: availableRooms.length >= numberOfRooms,
      totalAvailable: availableRooms.length,
      availableRooms,
      requested: numberOfRooms,
    };
  }

  /**
   * Step 1 & 2: Check room availability and initiate a temporary hold
   */
  async initiateBooking(createBookingDto: CreateBookingDto) {
    const {
      userId,
      roomIds,
      checkInDate,
      checkOutDate,
      guestName,
      guestEmail,
      guestPhone,
      numberOfGuests,
      specialRequests,
      bookingSource,
      promotionCode,
    } = createBookingDto;

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);

    if (checkOut <= checkIn) {
      throw new BadRequestException('Ngày trả phòng phải sau ngày nhận phòng');
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      // Step 1: Check rooms availability with pessimistic locking
      for (const roomId of roomIds) {
        // Lock the room record
        await tx.$queryRaw`SELECT id FROM "rooms" WHERE id = ${roomId} FOR UPDATE`;

        // 1. Kiểm tra booking PENDING còn hiệu lực
        const activePending = await tx.bookingRoom.findFirst({
          where: {
            roomId,
            booking: {
              status: BookingStatus.PENDING,
              expiresAt: { gt: now },
              AND: [
                { checkInDate: { lt: checkOut } },
                { checkOutDate: { gt: checkIn } },
              ],
            },
          },
          include: { booking: true },
        });

        // 2. Kiểm tra booking CONFIRMED/CHECKED_IN
        const confirmed = await tx.bookingRoom.findFirst({
          where: {
            roomId,
            booking: {
              status: {
                in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN],
              },
              AND: [
                { checkInDate: { lt: checkOut } },
                { checkOutDate: { gt: checkIn } },
              ],
            },
          },
        });

        const room = await tx.room.findUnique({
          where: { id: roomId },
        });

        if (!room) {
          throw new NotFoundException(`Không tìm thấy phòng với ID: ${roomId}`);
        }

        // 3. Kiểm tra phòng bảo trì/hỏng (không thể đặt)
        if (room.status === RoomStatus.MAINTENANCE || room.status === RoomStatus.OUT_OF_ORDER) {
          throw new ConflictException(
            `Phòng ${room.roomNumber} đang bảo trì, không thể đặt`,
          );
        }

        // 4. Final validation logic (date-based)
        if (confirmed) {
          throw new ConflictException(`Phòng ${room.roomNumber} đã có người đặt trong khoảng thời gian này`);
        }

        if (activePending) {
          const diffMs = activePending.booking.expiresAt!.getTime() - now.getTime();
          const diffMins = Math.ceil(diffMs / (60 * 1000));
          throw new ConflictException(
            `Phòng ${room.roomNumber} đang được người khác giữ, vui lòng quay lại sau ${diffMins} phút`,
          );
        }
      }

      // Step 2: Calculate pricing
      const pricing = await this.calculatePrice(
        roomIds,
        checkIn,
        checkOut,
        promotionCode,
      );

      // Generate booking code
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const count = await tx.booking.count({
        where: {
          bookingCode: {
            startsWith: `BK${dateStr}`,
          },
        },
      });
      const bookingCode = `BK${dateStr}${String(count + 1).padStart(3, '0')}`;

      // b. Tạo bản ghi Booking với trạng thái PENDING
      // c. Thiết lập expiresAt là 5 phút kể từ hiện tại
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

      const booking = await tx.booking.create({
        data: {
          bookingCode,
          userId,
          guestName,
          guestEmail,
          guestPhone,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          numberOfGuests,
          numberOfNights: pricing.numberOfNights,
          subtotal: pricing.subtotal,
          taxAmount: pricing.taxAmount,
          serviceCharge: pricing.serviceCharge,
          discountAmount: pricing.discountAmount,
          totalAmount: pricing.totalAmount,
          status: BookingStatus.PENDING,
          expiresAt,
          specialRequests,
          bookingSource,
        },
      });

      // Create BookingRoom records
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
      }

      return booking;
    });
  }

  /**
   * Calculate booking price
   */
  async calculatePrice(
    roomIds: string[],
    checkInDate: Date,
    checkOutDate: Date,
    promotionCode?: string,
  ) {
    const numberOfNights = differenceInDays(checkOutDate, checkInDate);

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
      const room = await this.prisma.room.findUnique({
        where: { id: roomId },
        include: { roomType: true },
      });

      if (!room) {
        throw new NotFoundException(`Không tìm thấy phòng ${roomId}`);
      }

      // Check for dynamic pricing (PriceCalendar)
      // For simplicity, we'll use base price from room type
      const pricePerNight = Number(room.roomType.basePrice);
      const roomTotal = pricePerNight * numberOfNights;

      roomPrices.push({
        roomId,
        pricePerNight,
        nights: numberOfNights,
        total: roomTotal,
      });

      subtotal += roomTotal;
    }

    // Apply promotion if provided
    let discountAmount = 0;
    if (promotionCode) {
      const promotion = await this.prisma.promotion.findUnique({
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

  
  async confirmPayment(bookingId: string) {
    const confirmedBooking = await this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          rooms: {
            include: {
              room: {
                include: { roomType: true },
              },
            },
          },
          user: true,
        },
      });

      if (!booking) {
        throw new NotFoundException('Không tìm thấy đơn đặt phòng');
      }

      // Kiểm tra trạng thái đơn hàng
      if (booking.status !== BookingStatus.PENDING) {
        throw new BadRequestException(
          'Đơn đặt phòng không ở trạng thái chờ thanh toán',
        );
      }

      // Kiểm tra xem đã hết hạn chưa
      if (booking.expiresAt && booking.expiresAt < new Date()) {
        throw new BadRequestException('Thời gian giữ phòng đã hết hạn');
      }

      // 1. Cập nhật Booking sang CONFIRMED
      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CONFIRMED },
        include: {
          rooms: {
            include: {
              room: { include: { roomType: true } },
            },
          },
          user: true,
        },
      });

      return updatedBooking;
    });

    // 2. Gửi email xác nhận cho khách (async, không block response)
    this.notificationsService.sendBookingConfirmation(confirmedBooking);

    // 3. Thông báo Admin có đơn đã thanh toán
    this.notificationsService.notifyAdminNewBooking(confirmedBooking);

    return confirmedBooking;
  }

  /**
   * Cancel a PENDING booking immediately (user abandoned payment)
   * Releases the room so other users can book it right away.
   */
  async cancelPending(bookingId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { rooms: true },
      });

      if (!booking) {
        throw new NotFoundException('Không tìm thấy đơn đặt phòng');
      }

      // Only the owner can cancel their own pending booking
      if (booking.userId !== userId) {
        throw new ForbiddenException('Bạn không có quyền hủy đơn này');
      }

      if (booking.status !== BookingStatus.PENDING) {
        throw new BadRequestException(
          'Chỉ có thể hủy đơn đang ở trạng thái chờ thanh toán',
        );
      }

      // 1. Mark booking as CANCELLED
      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.CANCELLED,
          staffNotes: `Người dùng hủy thanh toán lúc ${new Date().toLocaleString('vi-VN')}`,
        },
      });

      // 2. Release any related active RoomHolds
      const roomIds = booking.rooms.map((br) => br.roomId);
      if (roomIds.length > 0) {
        await tx.roomHold.updateMany({
          where: {
            roomId: { in: roomIds },
            userId: booking.userId,
            status: { in: ['ACTIVE', 'COMPLETED'] },
          },
          data: { status: 'RELEASED' },
        });
      }

      return updatedBooking;
    });
  }

  /**
   * Get all PENDING bookings with room info and expiration time
   */
  async getPendingHolds() {
    return this.prisma.booking.findMany({
      where: {
        status: BookingStatus.PENDING,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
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
      orderBy: {
        expiresAt: 'asc',
      },
    });
  }

  /**
   * Force release a pending hold (admin/manager only)
   */
  async forceRelease(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id },
        include: {
          rooms: true,
        },
      });

      if (!booking) {
        throw new NotFoundException('Không tìm thấy đơn đặt phòng');
      }

      if (booking.status !== BookingStatus.PENDING) {
        throw new BadRequestException(
          'Chỉ có thể giải phóng cưỡng bức đơn hàng đang ở trạng thái PENDING',
        );
      }

      // 1. Cập nhật trạng thái đơn hàng sang EXPIRED
      const updatedBooking = await tx.booking.update({
        where: { id },
        data: {
          status: BookingStatus.EXPIRED,
          staffNotes: `Giải phóng cưỡng bức bởi Admin tại ${new Date().toLocaleString()}`,
        },
      });

      // 2. Nếu có RoomHold liên quan, đánh dấu là EXPIRED
      const roomIds = booking.rooms.map((br) => br.roomId);
      await tx.roomHold.updateMany({
        where: {
          roomId: { in: roomIds },
          status: 'ACTIVE',
        },
        data: { status: 'EXPIRED' },
      });

      return updatedBooking;
    });
  }

  /**
   * Create a new booking
   */
  async create(createBookingDto: CreateBookingDto) {
    const {
      userId,
      roomIds,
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
    } = createBookingDto;

    // ========================
    // 1. VALIDATE DATE
    // ========================
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    if (checkOut <= checkIn) {
      throw new BadRequestException('Ngày trả phòng phải sau ngày nhận phòng');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkIn < today) {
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
      // 4. LOOP CHECK ROOMS
      // ========================
      for (const roomId of roomIds) {

        //  1. LOCK ROOM
        await tx.$queryRaw`
          SELECT id FROM "rooms"
          WHERE id = ${roomId}
          FOR UPDATE
        `;

        // 2. LOCK BOOKING_ROOMS
        await tx.$queryRaw`
          SELECT id FROM "booking_rooms"
          WHERE "room_id" = ${roomId}
          FOR UPDATE
        `;

        // 3. LOCK ROOM_HOLDS
        await tx.$queryRaw`
          SELECT id FROM "RoomHold"
          WHERE "roomId" = ${roomId}
          FOR UPDATE
        `;
        //LẤY ROOM SAU KHI LOCK
        const room = await tx.room.findUnique({
          where: { id: roomId },
        });
        if (!room) {
          throw new NotFoundException(`Không tìm thấy phòng ${roomId}`);
        }
        if (
          room.status === RoomStatus.MAINTENANCE ||
          room.status === RoomStatus.OUT_OF_ORDER
        ) {
          throw new ConflictException(
            `Phòng ${room.roomNumber} đang bảo trì, không thể đặt`,
          );
        }
        // 🔥 DOUBLE CHECK BOOKING (PESSIMISTIC LOCK FINAL)
        const overlappingBooking = await tx.bookingRoom.findFirst({
          where: {
            roomId,
            booking: {
              status: {
                in: [
                  BookingStatus.PENDING,
                  BookingStatus.CONFIRMED,
                  BookingStatus.CHECKED_IN,
                ],
              },
              AND: [
                { checkInDate: { lt: checkOut } },
                { checkOutDate: { gt: checkIn } },
              ],
            },
          },
        });

        if (overlappingBooking) {
          throw new ConflictException(
            `Phòng ${room.roomNumber} vừa bị người khác đặt (race condition)`,
          );
        }
        
        
        




        // ========================
        // CHECK HOLD (QUAN TRỌNG NHẤT)
        // ========================
        const hold = await tx.roomHold.findFirst({
          where: {
            roomId,
            userId,
            status: 'ACTIVE',
            expiresAt: { gt: new Date() },
            AND: [
              {
                checkInDate: { lt: checkOut },
                checkOutDate: { gt: checkIn },
              },
            ],
          },
        });

        if (!hold) {
          throw new BadRequestException(
            `Phòng ${room.roomNumber} chưa được giữ hoặc hold hết hạn`,
          );
        }
      }
      // ========================
      // 7. CALCULATE PRICE
      // ========================
      const pricing = await this.calculatePrice(
        roomIds,
        checkInDate,
        checkOutDate,
        promotionCode,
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
          userId,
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
          status: BookingStatus.PENDING,
          specialRequests,
          bookingSource,
        },
      });

      // ========================
      // 10. CREATE BOOKING ROOMS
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
      }

      // ========================
      // 11. RELEASE HOLD (booking đã được tạo, hold không còn cần thiết)
      // ========================
      await tx.roomHold.updateMany({
        where: {
          userId: String(userId),
          roomId: { in: roomIds },
          status: 'ACTIVE',
          AND: [
            {
              checkInDate: { lt: checkOut },
              checkOutDate: { gt: checkIn},
            },
          ],
        },
        data: {
          status: 'COMPLETED',
        },
      });

      // ========================
      // 13. RETURN FULL BOOKING
      // ========================
      const fullBooking = await tx.booking.findUnique({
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

      // Send notifications
      if (fullBooking) {
        this.notificationsService.notifyAdminNewBooking(fullBooking);
      }

      return fullBooking;
    });
  }

  async holdRooms(
    userId: string,
    roomIds: string[],
    checkInDate: Date,
    checkOutDate: Date,
  ) {
    // Delegate to RoomHoldsService which has Redis lock + pessimistic DB lock
    const results = [];
    for (const roomId of roomIds) {
      try {
        const hold = await this.roomHoldsService.createHold(
          userId,
          roomId,
          checkInDate,
          checkOutDate,
        );
        results.push(hold);
      } catch (error) {
        // If any room fails, release all previously created holds
        for (const created of results) {
          await this.roomHoldsService.releaseHold(userId, created.roomId);
        }
        throw error;
      }
    }

    return { message: 'Đã giữ phòng thành công', holds: results };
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

    if (booking.status !== BookingStatus.PENDING) {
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
              status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN, BookingStatus.PENDING] },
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
      [BookingStatus.PENDING]: [BookingStatus.CONFIRMED, BookingStatus.CANCELLED],
      [BookingStatus.CONFIRMED]: [BookingStatus.CHECKED_IN, BookingStatus.CANCELLED],
      [BookingStatus.CHECKED_IN]: [BookingStatus.CHECKED_OUT],
      [BookingStatus.CHECKED_OUT]: [],
      [BookingStatus.CANCELLED]: [],
      [BookingStatus.NO_SHOW]: [],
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
      if (status === BookingStatus.CHECKED_OUT) {
        updateData.checkOutTime = new Date();

        // Update rooms to CLEANING
        const roomIds = booking.rooms.map((br) => br.roomId);
        await tx.room.updateMany({
          where: { id: { in: roomIds } },
          data: { status: RoomStatus.CLEANING },
        });
      }

      if (status === BookingStatus.CANCELLED) {
        updateData.cancelledAt = new Date();
        // Không cần update Room.status — phòng tự động khả dụng
        // khi Booking không còn ở trạng thái CONFIRMED.
      }

      if (status === BookingStatus.CHECKED_IN) {
        updateData.checkInTime = new Date();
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
    const allowedStatuses: BookingStatus[] = [
      BookingStatus.PENDING,
      BookingStatus.CONFIRMED,
    ];

    if (!allowedStatuses.includes(booking.status)) {
      throw new BadRequestException(
        'Chỉ có thể hủy đặt phòng ở trạng thái PENDING hoặc CONFIRMED',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Cancel all pending/confirmed service bookings when room booking cancelled
      const serviceBookings = await tx.serviceBooking.findMany({
        where: {
          bookingId: id,
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        },
      });

      // Cancel each service booking
      for (const sb of serviceBookings) {
        await tx.serviceBooking.update({
          where: { id: sb.id },
          data: {
            status: BookingStatus.CANCELLED,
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
          status: BookingStatus.CANCELLED,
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

      // Không cần update Room.status — phòng tự động khả dụng
      // khi Booking chuyển sang CANCELLED.

      return updatedBooking;
    });
  }

  /**
   * Get booking with service charges for checkout
   */
  async getBookingForCheckout(id: string) {
    const booking = await this.findOne(id);

    // Get all service bookings
    const serviceBookings = await this.prisma.serviceBooking.findMany({
      where: {
        bookingId: id,
        status: { notIn: [BookingStatus.CANCELLED] },
      },
      include: {
        service: {
          select: {
            name: true,
            category: true,
          },
        },
      },
    });

    return {
      ...booking,
      serviceBookings,
      breakdown: {
        roomCharges: booking.subtotal,
        serviceCharges: booking.serviceCharge,
        taxAmount: booking.taxAmount,
        discountAmount: booking.discountAmount,
        totalAmount: booking.totalAmount,
        paidAmount: booking.paidAmount,
        balanceDue: Number(booking.totalAmount) - Number(booking.paidAmount),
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
}


import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Create an expired PENDING booking
  const userId = (await prisma.user.findFirst())?.id;
  const room = await prisma.room.findFirst({ where: { status: 'AVAILABLE' } });

  if (!userId || !room) {
    console.log('Setup failed: need user and available room.');
    return;
  }

  const expiredBooking = await prisma.booking.create({
    data: {
      bookingCode: 'EXPIRE_ME_' + Date.now(),
      userId,
      guestName: 'Expired Guest',
      guestEmail: 'expired@example.com',
      guestPhone: '0000000000',
      checkInDate: new Date(),
      checkOutDate: new Date(Date.now() + 86400000),
      numberOfGuests: 1,
      numberOfNights: 1,
      subtotal: 0,
      totalAmount: 0,
      status: 'PENDING',
      expiresAt: new Date(Date.now() - 10000), // Expired 10 seconds ago
      rooms: {
        create: {
          roomId: room.id,
          pricePerNight: 0,
          numberOfNights: 1,
          totalPrice: 0
        }
      }
    }
  });

  await prisma.room.update({ where: { id: room.id }, data: { status: 'HOLDING' } });

  console.log(`Created expired booking: ${expiredBooking.bookingCode} for room ${room.roomNumber}`);

  // Simulate cleanup logic
  try {
    const expired = await prisma.booking.findMany({
      where: {
        status: 'PENDING',
        expiresAt: { lt: new Date() }
      },
      include: { rooms: true }
    });

    console.log(`Found ${expired.length} expired bookings to clean up.`);

    for (const b of expired) {
      await prisma.$transaction(async (tx) => {
        await tx.booking.update({ where: { id: b.id }, data: { status: 'EXPIRED' } });
        const roomIds = b.rooms.map(br => br.roomId);
        await tx.room.updateMany({ where: { id: { in: roomIds } }, data: { status: 'AVAILABLE' } });
        console.log(`Cleaned up booking ${b.bookingCode}`);
      });
    }

    const checkBooking = await prisma.booking.findUnique({ where: { id: expiredBooking.id } });
    const checkRoom = await prisma.room.findUnique({ where: { id: room.id } });

    console.log(`Final Booking Status: ${checkBooking.status}`);
    console.log(`Final Room Status: ${checkRoom.status}`);

  } catch (e) {
    console.error('Cleanup test failed:', e.message);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());

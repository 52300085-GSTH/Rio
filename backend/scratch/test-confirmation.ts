
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Find a PENDING booking
  const booking = await prisma.booking.findFirst({
    where: { status: 'PENDING' },
    include: { rooms: true }
  });

  if (!booking) {
    console.log('No PENDING booking found for testing confirmation.');
    return;
  }

  console.log(`Testing confirmation for booking: ${booking.bookingCode}`);

  // Simulate confirmPayment logic
  try {
    await prisma.$transaction(async (tx) => {
       await tx.booking.update({
         where: { id: booking.id },
         data: { status: 'CONFIRMED' }
       });

       const roomIds = booking.rooms.map(br => br.roomId);
       await tx.room.updateMany({
         where: { id: { in: roomIds } },
         data: { status: 'BOOKED' }
       });
       
       console.log('Payment confirmed successfully in DB.');
    });

    const updatedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
    const updatedRooms = await prisma.room.findMany({ where: { id: { in: booking.rooms.map(r => r.roomId) } } });

    console.log(`Updated Booking status: ${updatedBooking.status}`);
    updatedRooms.forEach(r => {
      console.log(`Room ${r.roomNumber} status: ${r.status}`);
    });

  } catch (e) {
    console.error('Confirmation test failed:', e.message);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());

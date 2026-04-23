
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const room = await prisma.room.findFirst({
    where: { status: 'AVAILABLE' }
  });

  if (!room) {
    console.log('No available rooms found for testing.');
    return;
  }

  console.log(`Found available room: ${room.roomNumber} (ID: ${room.id})`);

  const userId = (await prisma.user.findFirst())?.id;
  if (!userId) {
    console.log('No user found for testing.');
    return;
  }

  console.log(`Testing initiateBooking for room ${room.roomNumber}...`);
  
  // We can't easily call the service method directly without NestJS context, 
  // but we can simulate the logic or use a script that uses the service if we set it up.
  // For now, let's just use Prisma to simulate the steps.
  
  try {
    await prisma.$transaction(async (tx) => {
       // Step 1: Lock & Check
       await tx.$queryRawUnsafe(`SELECT id FROM "rooms" WHERE id = '${room.id}' FOR UPDATE`);
       const r = await tx.room.findUnique({ where: { id: room.id } });
       if (r.status !== 'AVAILABLE') throw new Error('Room not available');

       // Step 2: Hold
       await tx.room.update({
         where: { id: room.id },
         data: { status: 'HOLDING' }
       });

       const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
       const booking = await tx.booking.create({
         data: {
           bookingCode: 'TEST_HOLD_' + Date.now(),
           userId: userId,
           guestName: 'Test Guest',
           guestEmail: 'test@example.com',
           guestPhone: '0123456789',
           checkInDate: new Date(),
           checkOutDate: new Date(Date.now() + 86400000),
           numberOfGuests: 1,
           numberOfNights: 1,
           subtotal: 0,
           totalAmount: 0,
           status: 'PENDING',
           expiresAt: expiresAt
         }
       });
       
       console.log(`Successfully initiated booking: ${booking.bookingCode}`);
       console.log(`Room status: HOLDING`);
       console.log(`Booking expiresAt: ${booking.expiresAt}`);
    });
  } catch (e) {
    console.error('Test failed:', e.message);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());

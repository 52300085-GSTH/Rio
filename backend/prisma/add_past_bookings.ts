import { PrismaClient, BookingStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting to add more past bookings data (Months 1-4)...');

  // 1. Get some rooms and a user
  const rooms = await prisma.room.findMany({
    include: { roomType: true },
    take: 10
  });

  const user = await prisma.user.findFirst({
    where: { role: { name: 'GUEST' } }
  }) || await prisma.user.findFirst();

  if (!user || rooms.length === 0) {
    console.error('No users or rooms found to create bookings');
    return;
  }

  const pastMonths = [1, 2, 3, 4]; // Jan, Feb, Mar, Apr
  
  for (const month of pastMonths) {
    console.log(`Adding detailed data for Month ${month}...`);
    
    // For each day in the month, add 1-3 bookings
    for (let day = 1; day <= 28; day += 2) { // Add every 2 days to keep it reasonable but dense
      const numBookingsToday = Math.floor(Math.random() * 3) + 1;
      
      for (let i = 0; i < numBookingsToday; i++) {
        try {
          const room = rooms[Math.floor(Math.random() * rooms.length)];
          
          const checkInDate = new Date(2026, month - 1, day);
          const checkOutDate = new Date(2026, month - 1, day + Math.floor(Math.random() * 3) + 1);
          const createdAt = new Date(2026, month - 1, day - Math.floor(Math.random() * 5) - 1);
          
          const numberOfNights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
          const subtotal = Number(room.roomType.basePrice) * numberOfNights;
          const taxAmount = subtotal * 0.1;
          const totalAmount = subtotal + taxAmount;

          // Added a timestamp suffix to ensure uniqueness even on re-runs
          const bookingCode = `REV-${month}-${day}-${i}-${Math.floor(Math.random() * 10000)}-${Date.now().toString().slice(-4)}`;

          await prisma.booking.create({
            data: {
              bookingCode,
              userId: user.id,
              guestName: `Guest ${month}/${day}-${i}`,
              guestEmail: `guest${month}${day}${i}@example.com`,
              guestPhone: `09${month}${day}${Math.floor(Math.random() * 1000000)}`,
              checkInDate,
              checkOutDate,
              numberOfGuests: 2,
              numberOfNights,
              subtotal,
              taxAmount,
              totalAmount,
              paidAmount: totalAmount,
              status: BookingStatus.CHECKED_OUT,
              createdAt,
              rooms: {
                create: {
                  roomId: room.id,
                  pricePerNight: room.roomType.basePrice,
                  numberOfNights,
                  totalPrice: subtotal
                }
              }
            }
          });
        } catch (error) {
          // If it's a unique constraint error, just skip it
          if (error.code === 'P2002') {
            continue;
          }
          throw error;
        }
      }
    }
  }

  console.log('Successfully added dense past bookings data.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

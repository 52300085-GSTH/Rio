
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // @ts-ignore - The client might not have the new types yet if generate failed
  console.log('Testing RoomStatus.HOLDING...');
  // Just a query to see if the DB accepts it
  try {
    const rooms = await prisma.room.findMany({
      where: {
        // @ts-ignore
        status: 'HOLDING'
      }
    });
    console.log('DB query successful. HOLDING status is recognized.');
  } catch (e) {
    console.error('DB query failed for HOLDING status:', e.message);
  }

  console.log('Testing Booking.expiresAt...');
  try {
    const bookings = await prisma.booking.findMany({
      where: {
        // @ts-ignore
        expiresAt: { not: null }
      }
    });
    console.log('DB query successful. expiresAt field is recognized.');
  } catch (e) {
    console.error('DB query failed for expiresAt field:', e.message);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());

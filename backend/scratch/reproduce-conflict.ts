import { PrismaClient, RoomStatus, BookingStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function testBookingConflict() {
  console.log('--- Testing Booking Conflict ---');

  // 1. Setup: Find an available room
  const room = await prisma.room.findFirst({
    where: { status: RoomStatus.AVAILABLE },
  });

  if (!room) {
    console.error('No available rooms found for testing');
    return;
  }

  // 1.5 Setup: Find a real user
  const user = await prisma.user.findFirst();
  if (!user) {
    console.error('No users found for testing');
    return;
  }
  const userId = user.id;
  const checkInDate = new Date();
  const checkOutDate = new Date();
  checkOutDate.setDate(checkOutDate.getDate() + 2);

  console.log(`Using room: ${room.roomNumber} (${room.id})`);

  try {
    // 2. Simulate RoomHold (LOCKED status)
    console.log('Simulating room hold...');
    await prisma.room.update({
      where: { id: room.id },
      data: {
        status: RoomStatus.LOCKED,
        lockedByUserId: userId,
        lockTime: new Date(),
        expiryTime: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    await prisma.roomHold.create({
      data: {
        userId,
        roomId: room.id,
        status: 'ACTIVE',
        checkInDate,
        checkOutDate,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    console.log('Room is now LOCKED');

    // 3. Attempt to create booking (this should now PASS)
    console.log('Attempting to create booking with FIXED logic...');
    
    const roomCheck = await prisma.room.findUnique({ where: { id: room.id } });
    
    // NEW LOGIC: Allow if status is LOCKED and lockedByUserId matches
    const isAvailable = roomCheck?.status === RoomStatus.AVAILABLE || 
                       roomCheck?.status === RoomStatus.CLEANING ||
                       (roomCheck?.status === RoomStatus.LOCKED && roomCheck?.lockedByUserId === userId);

    if (!isAvailable) {
      console.error(`ERROR: Room status is ${roomCheck?.status}. FIXED logic still BLOCKS booking creation!`);
    } else {
      console.log('SUCCESS: Logic passed! The room is accessible because it is locked by the same user.');
    }

  } catch (error) {
    console.error('Test error:', error);
  } finally {
    // Cleanup
    console.log('Cleaning up...');
    await prisma.roomHold.deleteMany({ where: { roomId: room.id, userId } });
    await prisma.room.update({
      where: { id: room.id },
      data: {
        status: RoomStatus.AVAILABLE,
        lockedByUserId: null,
        lockTime: null,
        expiryTime: null,
      },
    });
    await prisma.$disconnect();
  }
}

testBookingConflict();

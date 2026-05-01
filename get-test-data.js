const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findFirst();
  const room = await prisma.room.findFirst({
    where: { status: 'AVAILABLE' }
  });
  
  console.log('--- TEST DATA ---');
  console.log('User ID:', user?.id);
  console.log('Room ID:', room?.id);
  console.log('-----------------');
}

main().catch(console.error).finally(() => prisma.$disconnect());

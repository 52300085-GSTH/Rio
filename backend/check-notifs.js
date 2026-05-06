const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const notifications = await prisma.notification.findMany({
    where: {
      type: { in: ['NEW_REGISTRATION', 'NEW_BOOKING'] },
    },
    orderBy: { createdAt: 'desc' },
  });
  console.log('Total notifications:', notifications.length);
  console.log('Latest 5:', JSON.stringify(notifications.slice(0, 5), null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());

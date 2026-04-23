
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: {
      email: {
        in: ['admin@stayzy.vn', 'admin@stayzy.com']
      }
    },
    include: {
      role: true
    }
  });

  console.log('Found users:');
  users.forEach(u => {
    console.log(`- Email: ${u.email}, Status: ${u.status}, Role: ${u.role?.name}`);
  });
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());

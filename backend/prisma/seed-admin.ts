import { PrismaClient, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding admin account...');

  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: {
      name: 'ADMIN',
      description: 'System administrator',
      isSystem: true,
    },
  });

  const hashedPassword = await bcrypt.hash('Stayzy@123', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@stayzy.com' },
    update: {
      password: hashedPassword,
      roleId: adminRole.id,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: 'admin@stayzy.com',
      password: hashedPassword,
      fullName: 'Stayzy Admin',
      roleId: adminRole.id,
      status: UserStatus.ACTIVE,
    },
  });

  console.log('Admin account seeded successfully.');
  console.log(`Email: ${adminUser.email}`);
  console.log('Role: ADMIN');
}

main()
  .catch((error) => {
    console.error('Failed to seed admin account:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

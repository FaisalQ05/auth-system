import * as bcrypt from "bcrypt";
import { Role } from "generated/prisma/enums";
import { PrismaService } from "src/common/database/prisma";

export async function seedUsers(prisma: PrismaService) {
  const password = "abc123";
  const passwordHash = await bcrypt.hash(password, 10);

  const users = [
    {
      email: "admin@example.com",
      name: "Admin User",
      role: Role.ADMIN,
    },
    {
      email: "manager@example.com",
      name: "Manager User",
      role: Role.MANAGER,
    },
    {
      email: "user@example.com",
      name: "Normal User",
      role: Role.USER,
    },
  ];

  for (const user of users) {
    const existingUser = await prisma.user.findUnique({
      where: { email: user.email },
    });

    if (existingUser) {
      console.log(`${user.role} already exists: ${user.email}`);
      continue;
    }

    await prisma.user.create({
      data: {
        email: user.email,
        name: user.name,
        role: user.role,
        passwordHash,
      },
    });

    console.log(`${user.role} created: ${user.email}`);
  }

  console.log("Seeding completed successfully");
}

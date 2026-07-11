import { AuthProvider, Prisma, Role } from "generated/prisma/client";
import { DbClient } from "src/common/database/db.types";

export class UserRepository {
  constructor(private readonly db: DbClient) {}

  private getPrismaClient(tx?: Prisma.TransactionClient) {
    return tx ?? this.db;
  }

  findByEmail(email: string, tx?: Prisma.TransactionClient) {
    console.log("... findByEmail repository");
    try {
      const client = this.getPrismaClient(tx);
      return client.user.findUnique({ where: { email } });
    } catch (e) {
      console.log({ e });
      return null;
    }
  }

  findById(id: string, tx?: Prisma.TransactionClient) {
    const client = this.getPrismaClient(tx);
    return client.user.findUnique({ where: { id } });
  }

  create(
    data: {
      email: string;
      passwordHash?: string;
      name?: string;
      role: Role;
      provider: AuthProvider;
      providerId?: string;
    },
    tx?: Prisma.TransactionClient
  ) {
    const client = this.getPrismaClient(tx);
    return client.user.create({ data });
  }

  getUsers(tx?: Prisma.TransactionClient) {
    const client = this.getPrismaClient(tx);
    return client.user.findMany();
  }
}

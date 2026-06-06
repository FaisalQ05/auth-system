import { Prisma } from "generated/prisma/client";
import { PrismaService } from "./prisma";

export class UnitOfWork {
  constructor(private readonly prisma: PrismaService) {}

  async execute<T>(
    callback: (tx: Prisma.TransactionClient) => Promise<T>
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      return callback(tx);
    });
  }
}

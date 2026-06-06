import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "generated/prisma/client";
import { Pool } from "pg";
import { env, logger } from "src/config";

export class PrismaService extends PrismaClient {
  private readonly pool: Pool;

  constructor() {
    const pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: env.NODE_ENV === "production" ? 20 : 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 2_000,
    });

    const adapter = new PrismaPg(pool);
    super({ adapter });

    this.pool = pool;
  }

  async connect() {
    logger.info("Connecting to database...");
    await this.$connect();
    logger.info("Connected to database");
  }

  async disconnect() {
    logger.info("Disconnecting from database...");
    await this.$disconnect();
    await this.pool.end();
    logger.info("Disconnected from database");
  }
}

// Singleton ... same globalThis pattern to prevent hot-reload issues
const globalForPrisma = globalThis as unknown as {
  prismaService: PrismaService | undefined;
};

export const prismaService =
  globalForPrisma.prismaService ?? new PrismaService();

if (env.NODE_ENV !== "production") {
  globalForPrisma.prismaService = prismaService;
}

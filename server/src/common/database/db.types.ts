// infrastructure/prisma/db.types.ts

import { Prisma } from "generated/prisma/client";
import type { PrismaService } from "./prisma";

export type DbClient = PrismaService | Prisma.TransactionClient;

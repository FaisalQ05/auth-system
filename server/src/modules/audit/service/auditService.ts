import { AuthProvider } from "generated/prisma/enums";
import { LoginLogRepository } from "../repositories/login-log.respository";
import { Prisma } from "generated/prisma/client";

interface createLoginLogParams {
  userId: string;
  email?: string;
  provider: AuthProvider;
  ipAddress?: string;
  success: boolean;
}

export class AuditService {
  constructor(private readonly LoginLogRepository: LoginLogRepository) {}

  async createLoginLog(
    params: createLoginLogParams,
    context?: Prisma.TransactionClient
  ) {
    return this.LoginLogRepository.create(params, context);
  }

  async getLoginLogs() {
    return this.LoginLogRepository.getLogs();
  }
}

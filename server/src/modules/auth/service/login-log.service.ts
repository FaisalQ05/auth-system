import { AuthProvider, Prisma } from "generated/prisma/client";
import { LoginLogRepository } from "../../audit/repositories/login-log.respository";

interface createLoginLogParams {
  userId: string;
  email?: string;
  provider: AuthProvider;
  ipAddress?: string;
  success: boolean;
}

export class LoginLogService {
  constructor(private readonly LoginLogRepository: LoginLogRepository) {}

  async createLoginLog(
    params: createLoginLogParams,
    context?: Prisma.TransactionClient
  ) {
    return this.LoginLogRepository.create(params, context);
  }
}

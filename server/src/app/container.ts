import { OAuth2Client } from "google-auth-library";
import { prismaService } from "src/common/database/prisma";
import { UnitOfWork } from "src/common/database/unit-of-work";
import { env } from "src/config";
import { AuthController } from "src/modules/auth/controller/auth.controller";
import { LoginLogRepository } from "src/modules/audit/repositories/login-log.respository";
import { SessionRepository } from "src/modules/auth/repositories/session.repository";
import { UserRepository } from "src/modules/users/repositories/user.repository";
import { AuthService } from "src/modules/auth/service/auth.service";
import { JwtService } from "src/modules/auth/service/jwt.service";
import { HashService } from "src/modules/auth/service/password.service";
import { SessionService } from "src/modules/auth/service/session.service";
import { AuditService } from "src/modules/audit/service/auditService";
import { AuditController } from "src/modules/audit/controller/audit.controller";
import { UserService } from "src/modules/users/service/user.service";
import { UserController } from "src/modules/users/controller/user.controller";

export function createContainer() {
  // repos

  const unitOfWork = new UnitOfWork(prismaService);
  const userRepository = new UserRepository(prismaService);
  const sessionRepository = new SessionRepository(prismaService);
  const loginLogRepository = new LoginLogRepository(prismaService);
  // // infra services
  const jwtService = new JwtService();
  const hashService = new HashService();
  const sessionService = new SessionService(sessionRepository);
  const auditService = new AuditService(loginLogRepository);
  const userService = new UserService(userRepository);

  const googleClient = new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    "postmessage"
  );

  // services
  const authService = new AuthService(
    unitOfWork,
    userService,
    sessionService,
    auditService,
    hashService,
    jwtService,
    googleClient
  );
  //   // controllers
  const authController = new AuthController(authService);
  const auditController = new AuditController(auditService);
  const userController = new UserController(userService);
  return {
    authController,
    auditController,
    userController,
  };
}

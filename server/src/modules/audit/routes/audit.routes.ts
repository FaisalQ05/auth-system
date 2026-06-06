// src/modules/auth/auth.routes.ts

import { Router, type Router as ExpressRouter } from "express";

import { validate } from "src/common/middlewares/validate.middleware";
import { auth } from "src/common/middlewares/auth.middleware";

import { AuditController } from "../controller/audit.controller";
import { roles } from "src/common/middlewares/role.middleware";
import { Role } from "generated/prisma/enums";
import { JwtService } from "src/modules/auth/service/jwt.service";

export const createAuditRoutes = (
  controller: AuditController,
  jwtService: JwtService
): ExpressRouter => {
  const router = Router();

  router.get(
    "/login-logs",
    auth(jwtService),
    roles(Role.ADMIN),
    controller.getLoginLogs
  );

  return router;
};

// src/modules/auth/auth.routes.ts

import { Router, type Router as ExpressRouter } from "express";

import { auth } from "src/common/middlewares/auth.middleware";

import { UserController } from "../controller/user.controller";
import { roles } from "src/common/middlewares/role.middleware";
import { Role } from "generated/prisma/enums";
import { JwtService } from "src/modules/auth/service/jwt.service";

export const createUserRoutes = (
  controller: UserController,
  jwtService: JwtService
): ExpressRouter => {
  const router = Router();

  router.get(
    "/",
    auth(jwtService),
    roles(Role.ADMIN, Role.MANAGER),
    controller.getUsers
  );

  return router;
};

// src/common/middlewares/role.middleware.ts

import { NextFunction, Request, Response } from "express";
import { Role } from "generated/prisma/client";
import { ForbiddenException } from "../exceptions/forbidden.exception";

export const roles =
  (...allowedRoles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new ForbiddenException("Authentication required");
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenException(
        "You don't have permission to access this resource"
      );
    }

    next();
  };

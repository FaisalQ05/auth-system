// src/common/middlewares/auth.middleware.ts

import { NextFunction, Request, Response } from "express";
import { UnauthorizedException } from "../exceptions/unauthorized.exception";
import { JwtService } from "src/modules/auth/service/jwt.service";
import { Role } from "generated/prisma/enums";

export const auth =
  (jwtService: JwtService) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Authentication required");
    }

    const token = authHeader.split(" ")[1];

    console.log({ token });

    try {
      const payload = jwtService.verifyAccessToken(token);

      console.log({ payload });

      req.user = {
        userId: payload.userId,
        role: payload.role as Role,
      };

      next();
    } catch {
      throw new UnauthorizedException("Access token expired or invalid");
    }
  };

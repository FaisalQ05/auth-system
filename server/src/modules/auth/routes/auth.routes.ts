// src/modules/auth/auth.routes.ts

import { Router, type Router as ExpressRouter } from "express";
import { AuthController } from "../controller/auth.controller";
import { loginSchemas } from "../dto/login.schema";
import { validate } from "src/common/middlewares/validate.middleware";
import { auth } from "src/common/middlewares/auth.middleware";
import { JwtService } from "../service/jwt.service";

export const createAuthRoutes = (
  controller: AuthController,
  jwtService: JwtService
): ExpressRouter => {
  const router = Router();

  router.post(
    "/local-login",
    validate(loginSchemas.local),
    controller.localLogin
  );

  router.post(
    "/google-login",
    validate(loginSchemas.google),
    controller.googleLogin
  );

  router.get("/keycloak/redirect", controller.redirectToKeycloak);

  router.get("/keycloak/callback", controller.keycloakLogin);

  router.get("/keycloak/test", controller.testKeycloakDirect);
  router.get(
    "/keycloak/test/clear-sessions",
    controller.testClearKeycloakSessions
  );

  router.post("/refresh", controller.refresh);
  router.get("/me", auth(jwtService), controller.me);
  router.post("/logout", auth(jwtService), controller.logout);

  return router;
};

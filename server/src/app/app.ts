// src/app.ts

import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { apiLimiter } from "../common/middlewares/rate-limit.middleware";
import { corsOptions } from "../config/cors";
import { notFoundMiddleware } from "../common/middlewares/notFound.middleware";
import { errorMiddleware } from "../common/middlewares/error.middleware";
import { createAuthRoutes } from "src/modules/auth/routes/auth.routes";
import { createContainer } from "./container";
import { JwtService } from "src/modules/auth/service/jwt.service";
import { createAuditRoutes } from "src/modules/audit/routes/audit.routes";
import { createUserRoutes } from "src/modules/users/routes/user.routes";
import { mtlsMiddleware } from "src/common/middlewares/mtls.middleware";
import { TLSSocket } from "node:tls";

// Import module routes
// import userRoutes from "./modules/user/user.routes";

const app: Express = express();

app.set("trust proxy", true);

// Core middlewares
app.use(helmet());
app.use(cors(corsOptions));

// rate limit (global)
// app.use(apiLimiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(cookieParser());

// Health check
// Health check
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// app.get("/secure", mtlsMiddleware, (req, res) => {
//   const tlsSocket = req.socket as TLSSocket;

//   const cert = tlsSocket.getPeerCertificate();

//   res.json({
//     success: true,
//     message: "mTLS authentication successful",
//     certificate: cert.subject,
//   });
// });
const container = createContainer();
const jwtService = new JwtService();

// Module routes
app.use("/auth", createAuthRoutes(container.authController, jwtService));
app.use("/audit", createAuditRoutes(container.auditController, jwtService));
app.use("/users", createUserRoutes(container.userController, jwtService));

// Error handling (must be last)
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;

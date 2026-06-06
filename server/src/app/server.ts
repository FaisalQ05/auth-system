// src/server.ts
import https from "https";
import fs from "fs";
import path from "path";
import app from "./app";
import { prismaService } from "../common/database/prisma";
import { env, logger } from "../config";

const start = async () => {
  try {
    await prismaService.connect();

    // const server = https.createServer(
    //   {
    //     key: fs.readFileSync(path.resolve(process.cwd(), env.TLS_SERVER_KEY)),
    //     cert: fs.readFileSync(path.resolve(process.cwd(), env.TLS_SERVER_CERT)),

    //     // ca: fs.readFileSync(path.resolve(process.cwd(), env.TLS_CA_CERT)),

    //     requestCert: false,
    //     rejectUnauthorized: false, // REAL mTLS enforcement
    //   },
    //   app
    // );

    // server.listen(env.PORT, () => {
    //   logger.info(`🔐 HTTPS + mTLS server running on port ${env.PORT}`);
    // });

    const server = app.listen(env.PORT, () => {
      logger.info(`🚀 Server running on port ${env.PORT} [${env.NODE_ENV}]`);
    });

    const shutdown = async () => {
      logger.info("Shutting down...");

      server.close(async () => {
        await prismaService.disconnect();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    logger.error(`Failed to start server: ${error}`);
    process.exit(1);
  }
};

start();

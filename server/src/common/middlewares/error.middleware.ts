// src/common/middlewares/error.middleware.ts

import { Request, Response, NextFunction } from "express";
import { treeifyError, ZodError } from "zod";
import { Prisma } from "../../../generated/prisma/client";

import { AppException } from "../exceptions/app.exception";
import { handlePrismaError } from "../utils/prisma-error";

export const errorMiddleware = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: formatZodError(error),
      timestamp: new Date().toISOString(),
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const prismaError = handlePrismaError(error);

    return res.status(prismaError.statusCode).json({
      success: false,
      message: prismaError.message,
      timestamp: new Date().toISOString(),
    });
  }

  if (error instanceof AppException) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      errors: error.errors,
      timestamp: new Date().toISOString(),
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error",
    timestamp: new Date().toISOString(),
  });
};

function formatZodError(error: ZodError) {
  return error.issues.map((err) => ({
    field: err.path.join("."), // supports nested fields
    message: err.message,
  }));
}

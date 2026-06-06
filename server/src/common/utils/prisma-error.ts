import { Prisma } from "../../../generated/prisma/client";

export const handlePrismaError = (
  error: Prisma.PrismaClientKnownRequestError
) => {
  switch (error.code) {
    case "P2002":
      return {
        statusCode: 409,
        message: "Duplicate value",
      };

    case "P2025":
      return {
        statusCode: 404,
        message: "Record not found",
      };

    default:
      return {
        statusCode: 500,
        message: "Database error",
      };
  }
};

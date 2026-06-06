import { Response } from "express";

export const sendResponse = <T>(
  res: Response,
  {
    statusCode = 200,
    success = true,
    message = "Success",
    data,
  }: {
    statusCode?: number;
    success?: boolean;
    message?: string;
    data?: T;
  }
) => {
  return res.status(statusCode).json({
    success,
    message,
    data,
    timestamp: new Date().toISOString(),
  });
};

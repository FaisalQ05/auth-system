import { asyncHandler } from "src/common/utils/async-handler";
import { sendResponse } from "src/common/utils/response";
import { Request, Response } from "express";

import { AuditService } from "../service/auditService";

export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  getLoginLogs = asyncHandler(async (req: Request, res: Response) => {
    const loginLogs = await this.auditService.getLoginLogs();
    sendResponse(res, {
      data: loginLogs,
      message: "Login logs fetched successfully",
      statusCode: 200,
    });
  });
}

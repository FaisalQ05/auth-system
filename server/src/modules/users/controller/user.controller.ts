import { asyncHandler } from "src/common/utils/async-handler";
import { sendResponse } from "src/common/utils/response";
import { Request, Response } from "express";

import { UserService } from "../service/user.service";

export class UserController {
  constructor(private readonly userService: UserService) {}

  getUsers = asyncHandler(async (req: Request, res: Response) => {
    const users = await this.userService.getUsers();
    sendResponse(res, {
      data: users,
      message: "Users fetched successfully",
      statusCode: 200,
    });
  });
}

import { AppException } from "./app.exception";

export class BadRequestException extends AppException {
  constructor(message = "Bad Request", errors?: unknown) {
    super(message, 400, errors);
  }
}

import { AppException } from "./app.exception";

export class ForbiddenException extends AppException {
  constructor(message = "Forbidden", errors?: unknown) {
    super(message, 403, errors);
  }
}

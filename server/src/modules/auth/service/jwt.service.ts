import jwt, { JwtPayload } from "jsonwebtoken";
import { AppException } from "src/common/exceptions/app.exception";
import { env } from "src/config";

type AccessTokenPayload = JwtPayload & {
  userId: string;
  role: string;
};

type RefreshTokenPayload = JwtPayload & {
  userId: string;
  sessionId: string;
  role: string;
};

export class JwtService {
  private readonly issuer = "auth-api";

  signAccessToken(payload: AccessTokenPayload) {
    return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: "5s",
      issuer: this.issuer,
    });
  }

  signRefreshToken(payload: RefreshTokenPayload) {
    return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
      expiresIn: "7d",
      issuer: this.issuer,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
        issuer: this.issuer,
      });

      return decoded as AccessTokenPayload;
    } catch {
      throw new AppException("Access token expired or invalid", 401);
    }
  }

  verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
        issuer: this.issuer,
      });

      return decoded as RefreshTokenPayload;
    } catch {
      throw new AppException("Refresh token expired or invalid", 401);
    }
  }
}

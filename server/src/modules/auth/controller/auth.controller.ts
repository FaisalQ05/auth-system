import { asyncHandler } from "src/common/utils/async-handler";
import { AuthService } from "../service/auth.service";
import {
  LocalLoginDto,
  GoogleLoginDto,
  KeycloakLoginDto,
} from "../dto/login.schema";
import { sendResponse } from "src/common/utils/response";
import { Request, Response } from "express";
import { env } from "src/config";
import { ForbiddenException } from "src/common/exceptions/forbidden.exception";

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private getCookiesOptions(isProd: boolean) {
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "strict" : "lax",
      path: "/",
    } as const;
  }

  localLogin = asyncHandler(
    async (req: Request<{}, {}, LocalLoginDto>, res: Response) => {
      const body = req.body;
      const ip = req.ip;
      const { accessToken, refreshToken } = await this.authService.localLogin(
        body,
        ip
      );

      const isProd = env.NODE_ENV === "production";

      res.cookie("refreshToken", refreshToken, this.getCookiesOptions(isProd));

      sendResponse(res, {
        data: { accessToken },
        message: "Login successful",
        statusCode: 200,
      });
    }
  );

  googleLogin = asyncHandler(
    async (req: Request<{}, {}, GoogleLoginDto>, res: Response) => {
      const { code } = req.body;
      const ip = req.ip;
      const { accessToken, refreshToken } = await this.authService.googleLogin(
        code,
        ip
      );
      const isProd = env.NODE_ENV === "production";

      res.cookie("refreshToken", refreshToken, this.getCookiesOptions(isProd));

      sendResponse(res, {
        data: { accessToken },
        message: "Google login successful",
        statusCode: 200,
      });
    }
  );

  keycloakLogin = asyncHandler(async (req: Request, res: Response) => {
    console.log("🚀 KEYCLOAK SERVICE START Google.....");
    const code = (req.query.code as string) || "";
    const ip = req.ip;

    const isProd = env.NODE_ENV === "production";

    try {
      const result = await this.authService.keycloakLogin(code, ip);

      res.cookie(
        "refreshToken",
        result.refreshToken,
        this.getCookiesOptions(isProd)
      );

      // Redirect to frontend with access token in query param
      const redirectUrl = new URL(`${env.ORIGIN}/auth/keycloak/callback`);
      redirectUrl.searchParams.set("accessToken", result.accessToken);

      console.log("🚀 KEYCLOAK SERVICE END Google.....", {
        redirectUrl,
        red: redirectUrl.toString(),
      });

      return res.redirect(redirectUrl.toString());
    } catch (err: any) {
      console.log({ err });
      // On error, redirect to login with error message
      const redirectUrl = new URL(`${env.ORIGIN}/login`);
      redirectUrl.searchParams.set("error", "keycloak_failed");
      return res.redirect(redirectUrl.toString());
    }
  });

  redirectToKeycloak = asyncHandler(async (_req, res) => {
    const redirectUri = "http://localhost:4000/auth/google/callback";

    const url =
      `${env.KEYCLOAK_EXTERNAL_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/auth` +
      `?client_id=${env.KEYCLOAK_CLIENT_ID}` +
      `&response_type=code` +
      `&scope=openid email profile` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&kc_idp_hint=google`;

    res.redirect(url);
  });

  refresh = asyncHandler(async (req, res) => {
    const refreshToken = req?.cookies?.refreshToken;

    if (!refreshToken) {
      throw new ForbiddenException("Session expired. Please login");
    }

    const isProd = env.NODE_ENV === "production";

    try {
      const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
        await this.authService.refreshToken(refreshToken);

      // 🔐 Refresh token cookie (long-lived)
      res.cookie(
        "refreshToken",
        newRefreshToken,
        this.getCookiesOptions(isProd)
      );

      sendResponse(res, {
        data: { accessToken: newAccessToken },
        message: "Token refreshed",
        statusCode: 200,
      });
    } catch {
      res.clearCookie("refreshToken", this.getCookiesOptions(isProd));
      throw new ForbiddenException(
        "Invalid or expired refresh token. Please login again."
      );
    }
  });

  me = asyncHandler(async (req, res) => {
    const userId = req.user?.userId;

    if (!userId) {
      throw new ForbiddenException("Authentication required");
    }

    const user = await this.authService.getMe(userId);

    sendResponse(res, {
      data: user,
      message: "User fetched successfully",
      statusCode: 200,
    });
  });

  logout = asyncHandler(async (req, res) => {
    const isProd = env.NODE_ENV === "production";

    const refreshToken = req?.cookies?.refreshToken;

    if (!refreshToken) {
      throw new ForbiddenException("Session expired. Please login");
    } else {
      try {
        await this.authService.logOut(refreshToken);
        res.clearCookie("refreshToken", this.getCookiesOptions(isProd));
        sendResponse(res, {
          data: {},
          message: "Logout successful",
        });
      } catch {
        res.clearCookie("refreshToken", this.getCookiesOptions(isProd));
        throw new ForbiddenException(
          "Invalid or expired refresh token. Please login again."
        );
      }
    }
  });
}

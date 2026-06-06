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

      return res.redirect(redirectUrl.toString());
    } catch (err: any) {
      // On error, redirect to login with error message
      const redirectUrl = new URL(`${env.ORIGIN}/login`);
      redirectUrl.searchParams.set("error", "keycloak_failed");
      return res.redirect(redirectUrl.toString());
    }
  });

  redirectToKeycloak = asyncHandler(async (_req, res) => {
    const params = new URLSearchParams({
      client_id: env.KEYCLOAK_CLIENT_ID,
      response_type: "code",
      scope: "openid profile email",
      redirect_uri: env.KEYCLOAK_REDIRECT_URI,
    });

    const url =
      `${env.KEYCLOAK_EXTERNAL_URL}/realms/${env.KEYCLOAK_REALM}` +
      `/protocol/openid-connect/auth?${params.toString()}`;

    console.log({ url });

    res.redirect(url);
  });

  // Add this method to AuthController
  testKeycloakDirect = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Test 1: Check if Keycloak is reachable
      console.log("Testing Keycloak connectivity...");
      const realmResponse = await fetch(
        `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}`
      );

      const results = {
        realmReachable: realmResponse.ok,
        realmStatus: realmResponse.status,
        tokenEndpointWorking: false,
        error: null as string | null,
      };

      if (!realmResponse.ok) {
        results.error = `Realm not reachable: ${realmResponse.status}`;
        sendResponse(res, {
          data: results,
          message: "Keycloak test results",
          statusCode: 200,
        });
        return;
      }

      // Test 2: Try to get a token using client credentials (to verify client exists)
      const tokenResponse = await fetch(
        `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            grant_type: "client_credentials",
            client_id: env.KEYCLOAK_CLIENT_ID,
            client_secret: env.KEYCLOAK_CLIENT_SECRET,
          }),
        }
      );

      results.tokenEndpointWorking = tokenResponse.ok;

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        results.error = `Client credentials failed: ${tokenResponse.status} - ${errorText}`;
      }

      sendResponse(res, {
        data: results,
        message: "Keycloak diagnostics",
        statusCode: 200,
      });
    } catch (error: any) {
      sendResponse(res, {
        data: { error: error.message },
        message: "Keycloak test failed",
        statusCode: 500,
      });
    }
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

  testClearKeycloakSessions = asyncHandler(
    async (req: Request, res: Response) => {
      const { email } = req.query as { email: string };

      if (!email) {
        return sendResponse(res, {
          data: {},
          message: "email query param required",
          statusCode: 400,
        });
      }

      await this.authService.clearAllKeycloakSessions(email);

      sendResponse(res, {
        data: {},
        message: "All Keycloak sessions cleared",
        statusCode: 200,
      });
    }
  );
}

// modules/auth/auth.service.ts

import { UnitOfWork } from "src/common/database/unit-of-work";
import { HashService } from "./password.service";
import { JwtService } from "./jwt.service";
import { LocalLoginDto } from "../dto/login.schema";
import { AppException } from "src/common/exceptions/app.exception";
import { SessionService } from "./session.service";
import { randomUUID } from "crypto";
import { OAuth2Client } from "google-auth-library";
import { env } from "src/config";
import { AuditService } from "src/modules/audit/service/auditService";
import { UserService } from "src/modules/users/service/user.service";
import * as jose from "jose";

export class AuthService {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly userService: UserService,
    private readonly sessionService: SessionService,
    private readonly auditService: AuditService,
    private readonly hashService: HashService,
    private readonly jwtService: JwtService,
    private readonly googleClient: OAuth2Client
  ) {}

  async localLogin(dto: LocalLoginDto, ip: string | undefined) {
    const { email, password } = dto;

    const sessionId = randomUUID();

    return this.unitOfWork.execute(async (tx) => {
      const exists = await this.userService.findByEmail(email, tx);
      if (!exists) {
        throw new AppException("User not found", 404);
      }
      const isValid = await this.hashService.compare(
        password,
        exists.passwordHash!
      );
      if (!isValid) {
        throw new AppException("Invalid credentials", 400);
      }
      const accessToken = this.jwtService.signAccessToken({
        userId: exists.id,
        role: exists.role,
      });
      const refreshToken = this.jwtService.signRefreshToken({
        userId: exists.id,
        sessionId,
        role: exists.role,
      });

      const refreshTokenHash = await this.hashService.hash(refreshToken);

      await this.sessionService.createSession(
        {
          refreshTokenHash,
          userId: exists.id,
          expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
          ipAddress: ip,
          id: sessionId,
        },
        tx
      );

      await this.auditService.createLoginLog(
        {
          userId: exists.id,
          email,
          provider: exists.provider,
          ipAddress: ip,
          success: true,
        },
        tx
      );

      return {
        accessToken,
        refreshToken,
      };
    });
  }

  async googleLogin(code: string, ip?: string) {
    console.log({ ip, code });
    const sessionId = randomUUID();

    return this.unitOfWork.execute(async (tx) => {
      const { tokens } = await this.googleClient.getToken(code);

      const idToken = tokens.id_token;

      if (!idToken) {
        throw new AppException("Google token missing", 401);
      }

      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();

      if (!payload?.email) {
        throw new AppException("Google email missing", 401);
      }

      let user = await this.userService.findByEmail(payload.email, tx);

      if (!user) {
        user = await this.userService.createUser(
          {
            email: payload.email,
            name: payload.name ?? "",
            provider: "GOOGLE",
            role: "USER",
            providerId: payload.sub,
          },
          tx
        );
      }
      const accessToken = this.jwtService.signAccessToken({
        userId: user.id,
        role: user.role,
      });
      const refreshToken = this.jwtService.signRefreshToken({
        userId: user.id,
        sessionId,
        role: user.role,
      });

      const refreshTokenHash = await this.hashService.hash(refreshToken);

      await this.sessionService.createSession(
        {
          refreshTokenHash,
          userId: user.id,
          expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
          ipAddress: ip,
          id: sessionId,
        },
        tx
      );

      await this.auditService.createLoginLog(
        {
          userId: user.id,
          email: payload.email,
          provider: user.provider,
          ipAddress: ip,
          success: true,
        },
        tx
      );

      return {
        accessToken,
        refreshToken,
      };
    });
  }

  async keycloakLogin(code: string, ip?: string) {
    const sessionId = randomUUID();

    console.log("==================================");
    console.log("🚀 KEYCLOAK SERVICE START");
    console.log("📩 CODE:", code);
    console.log("🌐 IP:", ip);
    console.log("🆔 SESSION:", sessionId);
    console.log("🔗 KEYCLOAK_EXTERNAL_URL:", env.KEYCLOAK_EXTERNAL_URL);
    console.log("🔗 KEYCLOAK_INTERNAL_URL:", env.KEYCLOAK_INTERNAL_URL);
    console.log("==================================");

    return this.unitOfWork.execute(async (tx) => {
      console.log("➡️ Exchanging code for token...");

      const tokenUrl =
        `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}` +
        `/protocol/openid-connect/token`;

      console.log("🔗 TOKEN URL:", tokenUrl);

      const body = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: env.KEYCLOAK_CLIENT_ID,
        client_secret: env.KEYCLOAK_CLIENT_SECRET,
        code,
        redirect_uri: env.KEYCLOAK_REDIRECT_URI,
      });

      console.log("📦 REQUEST BODY:", Object.fromEntries(body));

      let tokenResponse;
      try {
        tokenResponse = await fetch(tokenUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body,
        });
      } catch (fetchError: any) {
        console.error("❌ FETCH FAILED - Cannot reach Keycloak");
        console.error("Error message:", fetchError.message);
        console.error("Attempted URL:", tokenUrl);
        throw new AppException(
          `Cannot connect to Keycloak at ${env.KEYCLOAK_INTERNAL_URL}. Please ensure Keycloak is running.`,
          503
        );
      }

      console.log("📡 TOKEN RESPONSE STATUS:", tokenResponse.status);

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        console.error("❌ TOKEN ENDPOINT ERROR:", errorText);
        throw new AppException(
          `Keycloak token exchange failed: ${tokenResponse.status} - ${errorText}`,
          401
        );
      }

      const tokens = await tokenResponse.json();
      console.log("📦 TOKEN RESPONSE KEYS:", Object.keys(tokens));

      if (!tokens.access_token) {
        console.error("❌ NO ACCESS TOKEN RECEIVED");
        console.error("Full response:", tokens);
        throw new AppException("Keycloak token missing", 401);
      }

      console.log("➡️ Verifying ID token...");

      let JWKS;
      try {
        JWKS = jose.createRemoteJWKSet(
          new URL(
            `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/certs`
          )
        );
      } catch (urlError: any) {
        console.error("❌ Invalid JWKS URL:", urlError.message);
        throw new AppException("Invalid Keycloak configuration", 500);
      }

      let payload;
      try {
        const result = await jose.jwtVerify(tokens.id_token, JWKS, {
          issuer: `${env.KEYCLOAK_EXTERNAL_URL}/realms/${env.KEYCLOAK_REALM}`,
          audience: env.KEYCLOAK_CLIENT_ID,
        });
        payload = result.payload;
      } catch (verifyError: any) {
        console.error("❌ JWT Verification failed:", verifyError.message);
        throw new AppException("Invalid ID token from Keycloak", 401);
      }

      console.log("🧑 USER PAYLOAD:", {
        email: payload.email,
        name: payload.name,
        sub: payload.sub,
      });

      if (!payload.email) {
        console.error("❌ EMAIL MISSING IN TOKEN");
        console.error("Available payload fields:", Object.keys(payload));
        throw new AppException("Keycloak email missing", 401);
      }

      console.log("➡️ Finding user in DB...");

      let user = await this.userService.findByEmail(
        payload.email as string,
        tx
      );

      if (!user) {
        console.log("👤 Creating new user for:", payload.email);
        user = await this.userService.createUser(
          {
            email: payload.email as string,
            name: (payload.name as string) ?? "",
            provider: "KEYCLOAK",
            providerId: payload.sub!,
            role: "USER",
          },
          tx
        );
      } else {
        console.log("✅ Existing user found:", user.id);
      }

      const accessToken = this.jwtService.signAccessToken({
        userId: user.id,
        role: user.role,
      });

      const refreshToken = this.jwtService.signRefreshToken({
        userId: user.id,
        sessionId,
        role: user.role,
      });

      const refreshTokenHash = await this.hashService.hash(refreshToken);

      await this.sessionService.createSession(
        {
          id: sessionId,
          userId: user.id,
          refreshTokenHash,
          ipAddress: ip,
          expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
        },
        tx
      );

      await this.auditService.createLoginLog(
        {
          userId: user.id,
          email: user.email,
          provider: user.provider,
          ipAddress: ip,
          success: true,
        },
        tx
      );

      console.log("✅ KEYCLOAK LOGIN COMPLETE");
      return {
        accessToken,
        refreshToken,
      };
    });
  }

  async refreshToken(token: string) {
    return this.unitOfWork.execute(async (tx) => {
      const payload = this.jwtService.verifyRefreshToken(token);
      const session = await this.sessionService.getSession(
        payload.userId,
        payload.sessionId,
        tx
      );
      if (!session) {
        throw new AppException("Session not found", 404);
      }
      const matchSession = await this.hashService.compare(
        token,
        session.refreshTokenHash!
      );
      if (!matchSession) {
        throw new AppException("Session not valid", 404);
      }

      const newAccessToken = this.jwtService.signAccessToken({
        userId: session.userId,
        role: payload.role,
      });
      const newRefreshToken = this.jwtService.signRefreshToken({
        userId: payload.userId,
        sessionId: session.id,
        role: payload.role,
      });

      const newRefreshTokenHash = await this.hashService.hash(newRefreshToken);

      const newExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

      await this.sessionService.refreshSession(
        session.id,
        newRefreshTokenHash,
        newExpiresAt,
        tx
      );
      return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    });
  }

  async getMe(userId: string) {
    const user = await this.userService.findByUserId(userId);
    if (!user) {
      throw new AppException("User not found", 404);
    }

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      provider: user.provider,
    };
  }

  async logOut(token: string) {
    console.log(".....Logging out");
    return this.unitOfWork.execute(async (tx) => {
      const payload = this.jwtService.verifyRefreshToken(token);

      const [user, session] = await Promise.all([
        this.userService.findByUserId(payload.userId, tx),
        this.sessionService.getSession(payload.userId, payload.sessionId, tx),
      ]);

      await this.sessionService.deleteSession(
        payload.userId,
        payload.sessionId,
        tx
      );

      if (
        user?.provider === "KEYCLOAK" &&
        session &&
        session?.keycloakRefreshToken
      ) {
        await this.keycloakLogout(session.keycloakRefreshToken);
      }
    });
  }

  private async keycloakLogout(keycloakRefreshToken: string) {
    console.log(".....Terminating Keycloak session");
    try {
      const res = await fetch(
        `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/logout`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: env.KEYCLOAK_CLIENT_ID,
            client_secret: env.KEYCLOAK_CLIENT_SECRET,
            refresh_token: keycloakRefreshToken, // ← this kills the specific session
          }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        console.error("❌ Keycloak logout failed:", res.status, text);
      } else {
        console.log("✅ Keycloak SSO session terminated");
      }
    } catch (err) {
      console.error("Keycloak SSO logout failed (non-fatal):", err);
    }
  }

  async clearAllKeycloakSessions(email: string) {
    // Step 1: Get admin access token
    const tokenRes = await fetch(
      `${env.KEYCLOAK_INTERNAL_URL}/realms/master/protocol/openid-connect/token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "password",
          client_id: "admin-cli",
          username: env.KEYCLOAK_ADMIN, // "admin"
          password: env.KEYCLOAK_ADMIN_PASSWORD, // "admin"
        }),
      }
    );

    const { access_token } = await tokenRes.json();

    // Step 2: Find user by email
    const usersRes = await fetch(
      `${env.KEYCLOAK_INTERNAL_URL}/admin/realms/${
        env.KEYCLOAK_REALM
      }/users?email=${encodeURIComponent(email)}&exact=true`,
      {
        headers: { Authorization: `Bearer ${access_token}` },
      }
    );

    const users = await usersRes.json();

    if (!users.length) {
      throw new AppException("Keycloak user not found", 404);
    }

    const keycloakUserId = users[0].id;

    // Step 3: Nuke all sessions for that user
    const logoutRes = await fetch(
      `${env.KEYCLOAK_INTERNAL_URL}/admin/realms/${env.KEYCLOAK_REALM}/users/${keycloakUserId}/logout`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${access_token}` },
      }
    );

    if (!logoutRes.ok) {
      const text = await logoutRes.text();
      throw new AppException(`Keycloak session clear failed: ${text}`, 500);
    }

    console.log(`✅ All Keycloak sessions cleared for ${email}`);
  }
}

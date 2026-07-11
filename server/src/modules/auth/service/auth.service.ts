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

const JWKS = jose.createRemoteJWKSet(
  new URL(
    `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/certs`
  )
);

interface KeycloakIdTokenPayload extends jose.JWTPayload {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  given_name: string;
  family_name: string;
  preferred_username: string;
}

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

  private async keycloakLogout(refreshToken: string) {
    const response = await fetch(
      `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/logout`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: env.KEYCLOAK_CLIENT_ID,
          refresh_token: refreshToken,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(await response.text());
    }
  }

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
      const redirectUri = "http://localhost:4000/auth/google/callback";
      const response = await fetch(
        `${env.KEYCLOAK_INTERNAL_URL}/realms/${env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            grant_type: "authorization_code",
            client_id: env.KEYCLOAK_CLIENT_ID,
            code,
            redirect_uri: redirectUri,
          }),
        }
      );

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Token exchange failed: ${error}`);
      }

      const tokens = await response.json();

      console.log({ tokens });

      const { payload } = await jose.jwtVerify(tokens.id_token, JWKS, {
        issuer: `${env.KEYCLOAK_EXTERNAL_URL}/realms/${env.KEYCLOAK_REALM}`,
        audience: env.KEYCLOAK_CLIENT_ID,
      });
      const userPayload = payload as KeycloakIdTokenPayload;

      console.log({ userPayload });

      let user = await this.userService.findByEmail(userPayload.email, tx);
      console.log({ user });

      if (!user) {
        user = await this.userService.createUser(
          {
            email: userPayload.email,
            name: userPayload.name ?? "",
            provider: "KEYCLOAK",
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

      console.log({ accessToken, refreshToken });

      console.log({ refreshTokenHash });

      await this.sessionService.createSession(
        {
          refreshTokenHash,
          keycloakRefreshToken: tokens.refresh_token,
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
          email: userPayload.email,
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

      if (
        // user?.provider === "KEYCLOAK" &&
        session?.keycloakRefreshToken
      ) {
        try {
          await this.keycloakLogout(session.keycloakRefreshToken);
        } catch (err) {
          // log the error but don't prevent logout
          console.error("Keycloak logout failed", err);
        }
      }

      await this.sessionService.deleteSession(
        payload.userId,
        payload.sessionId,
        tx
      );
    });
  }
}

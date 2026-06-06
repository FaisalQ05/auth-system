import { z } from "zod";
import dotenv from "dotenv";
import path from "path";
// 1. Load base env first
dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
});

// 2. Override with local env
dotenv.config({
  path: path.resolve(process.cwd(), ".env.local"),
  override: true,
});

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.string().default("3000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  ORIGIN: z.string().min(1, "ORIGIN is required"),
  JWT_ACCESS_SECRET: z.string().min(1, "JWT_ACCESS_SECRET is required"),
  JWT_REFRESH_SECRET: z.string().min(1, "JWT_REFRESH_SECRET is required"),
  GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
  GOOGLE_CLIENT_SECRET: z.string().min(1, "GOOGLE_CLIENT_SECRET is required"),

  // Keycloak

  KEYCLOAK_ADMIN: z.string().min(1, "KEYCLOAK_ADMIN is required"),
  KEYCLOAK_ADMIN_PASSWORD: z.string().min(1, "KEYCLOAK_ADMIN is required"),

  KEYCLOAK_INTERNAL_URL: z.url("KEYCLOAK_URL must be a valid URL"),
  KEYCLOAK_EXTERNAL_URL: z.url("KEYCLOAK_URL must be a valid URL"),

  KEYCLOAK_REALM: z.string().min(1, "KEYCLOAK_REALM is required"),

  KEYCLOAK_CLIENT_ID: z.string().min(1, "KEYCLOAK_CLIENT_ID is required"),

  KEYCLOAK_CLIENT_SECRET: z
    .string()
    .min(1, "KEYCLOAK_CLIENT_SECRET is required"),

  KEYCLOAK_REDIRECT_URI: z.url("KEYCLOAK_REDIRECT_URI must be a valid URL"),

  // mTLS
  TLS_CA_CERT: z.string().min(1, "TLS_CA_CERT is required"),

  TLS_SERVER_CERT: z.string().min(1, "TLS_SERVER_CERT is required"),

  TLS_SERVER_KEY: z.string().min(1, "TLS_SERVER_KEY is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;

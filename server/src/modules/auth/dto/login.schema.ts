import { z } from "zod";

export const loginSchemas = {
  local: z.object({
    email: z.email().toLowerCase(),
    password: z.string().min(6).toLowerCase(),
  }),

  google: z.object({
    code: z.string().min(1),
  }),

  keycloak: z.object({
    code: z.string().min(1),
  }),
};

export type LocalLoginDto = z.infer<typeof loginSchemas.local>;
export type GoogleLoginDto = z.infer<typeof loginSchemas.google>;
export type KeycloakLoginDto = z.infer<typeof loginSchemas.keycloak>;

// src/types/express.d.ts

import { Role } from "generated/prisma/client";
import { PeerCertificate } from "tls";

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: Role;
      };
      clientCert?: PeerCertificate;
    }
  }
}

export {};

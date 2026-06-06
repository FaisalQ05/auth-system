import { Request, Response, NextFunction } from "express";
import { TLSSocket } from "tls";

export const mtlsMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const socket = req.socket as TLSSocket;

  const cert = socket.getPeerCertificate();

  if (!socket.authorized) {
    return res.status(401).json({
      success: false,
      message: "mTLS required",
    });
  }

  if (!cert || !cert.subject) {
    return res.status(401).json({
      success: false,
      message: "Invalid client certificate",
    });
  }

  req.clientCert = cert;
  next();
};

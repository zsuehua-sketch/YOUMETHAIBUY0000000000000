import jwt from "jsonwebtoken";

export interface AuthPayload {
  id: number;
  username: string;
  name: string;
  role: "admin" | "manager" | "staff" | "viewer";
}

export function signToken(payload: AuthPayload) {
  const secret = process.env.JWT_SECRET || "dev_secret_change_me";
  const expiresIn = process.env.JWT_EXPIRES_IN || "8h";
  return jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions);
}

export function verifyToken(token: string): AuthPayload {
  const secret = process.env.JWT_SECRET || "dev_secret_change_me";
  return jwt.verify(token, secret) as AuthPayload;
}

import jwt from "jsonwebtoken";

export const AUTH_COOKIE = "intellixy_session";
const EXPIRES_IN = "7d";

const isProduction = process.env.NODE_ENV === "production";
/** Mismas opciones que en Express; con web y API en el mismo origen ya no hace falta sameSite:"none". */
export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: isProduction,
  maxAge: 7 * 24 * 60 * 60,
  path: "/",
};

export interface SessionPayload {
  userId: string;
}

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Falta JWT_SECRET en el .env");
  }
  return secret;
}

export function signSession(payload: SessionPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: EXPIRES_IN });
}

export function verifySession(token: string): SessionPayload {
  return jwt.verify(token, getSecret()) as SessionPayload;
}

/**
 * Token del correo de recuperación. Se firma con el hash de la contraseña actual dentro de la clave, así
 * deja de valer en cuanto la contraseña cambia (un solo uso, sin guardar nada en la base) y nunca sirve
 * como sesión.
 */
const resetKey = (passwordHash: string) => `${getSecret()}:reset:${passwordHash}`;

export function signPasswordReset(userId: string, passwordHash: string): string {
  return jwt.sign({ resetFor: userId }, resetKey(passwordHash), { expiresIn: "30m" });
}

/** De quién dice ser el token, sin comprobarlo todavía: hace falta para saber con qué hash verificarlo. */
export function passwordResetUserId(token: string): string | null {
  const payload = jwt.decode(token);
  return payload && typeof payload === "object" && typeof payload.resetFor === "string" ? payload.resetFor : null;
}

export function isValidPasswordReset(token: string, passwordHash: string): boolean {
  try {
    jwt.verify(token, resetKey(passwordHash));
    return true;
  } catch {
    return false;
  }
}

import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AUTH_COOKIE,
  AUTH_COOKIE_OPTIONS,
  isValidPasswordReset,
  passwordResetUserId,
  signSession,
} from "@/server/auth/jwt";
import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db/client";
import { users } from "@/server/db/schema";
import { isUuid } from "@/server/http/access";
import { withRoute } from "@/server/http/safe";

const schema = z.object({ token: z.string().min(1), password: z.string().min(8).max(200) });

const expired = () =>
  NextResponse.json({ error: "Este enlace ya no sirve. Pide uno nuevo.", code: "INVALID_RESET" }, { status: 400 });

/** Cambia la contraseña con el token del correo y deja la sesión iniciada. */
export const POST = withRoute(async (request: NextRequest) => {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "La contraseña debe tener al menos 8 caracteres" }, { status: 400 });
  }
  const { token, password } = parsed.data;

  const userId = passwordResetUserId(token);
  if (!userId || !isUuid(userId)) return expired();
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user || !isValidPasswordReset(token, user.passwordHash)) return expired();

  // La condición sobre el hash anterior impide usar el mismo enlace dos veces a la vez.
  const [updated] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(password) })
    .where(and(eq(users.id, user.id), eq(users.passwordHash, user.passwordHash)))
    .returning({ id: users.id, name: users.name, email: users.email });
  if (!updated) return expired();

  const session = signSession({ userId: updated.id });
  const res = NextResponse.json({ user: updated, token: session });
  res.cookies.set(AUTH_COOKIE, session, AUTH_COOKIE_OPTIONS);
  return res;
});

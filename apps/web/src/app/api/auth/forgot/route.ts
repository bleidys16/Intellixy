import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendPasswordReset } from "@/server/email/passwordReset";
import { emailConfigured } from "@/server/email/send";
import { withRoute } from "@/server/http/safe";

const schema = z.object({ email: z.string().trim().email() });

/** Pide el correo para cambiar la contraseña. Responde igual exista o no la cuenta. */
export const POST = withRoute(async (request: NextRequest) => {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Escribe un email válido" }, { status: 400 });
  }
  if (!emailConfigured()) {
    return NextResponse.json({ error: "La recuperación por correo todavía no está disponible" }, { status: 503 });
  }
  // La búsqueda y el envío van después de responder: así ni el tiempo de respuesta delata quién tiene cuenta.
  const { email } = parsed.data;
  after(() => sendPasswordReset(email).catch((err) => console.error("No se pudo enviar la recuperación:", err)));
  return NextResponse.json({ ok: true });
});

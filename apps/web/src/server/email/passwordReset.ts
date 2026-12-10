import { eq, sql } from "drizzle-orm";
import { signPasswordReset } from "../auth/jwt";
import { db } from "../db/client";
import { users } from "../db/schema";
import { countUsageLastDay, recordUsage, refundUsage } from "../usage";
import { sendEmail } from "./send";

/** Tope de correos de recuperación por cuenta al día, para que nadie use la app para llenarle la bandeja a otro. */
const MAX_PER_DAY = 3;

/**
 * La dirección pública de la app. Nunca se saca de la petición: alguien podría falsificarla y hacer que
 * el enlace del correo apunte a su propio sitio.
 */
function appUrl(): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return process.env.NODE_ENV === "production" ? "https://intellixy-web.vercel.app" : "http://localhost:3000";
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Manda el enlace para cambiar la contraseña, si hay una cuenta con ese email. */
export async function sendPasswordReset(email: string): Promise<void> {
  const user =
    (await db.query.users.findFirst({ where: eq(users.email, email) })) ??
    (await db.query.users.findFirst({ where: sql`lower(${users.email}) = ${email.toLowerCase()}` }));
  if (!user) return;
  if ((await countUsageLastDay(user.id, "password_reset")) >= MAX_PER_DAY) return;
  const usageEventId = await recordUsage(user.id, "password_reset");

  // El token va después de "#" para que no quede guardado en los registros del servidor.
  const link = `${appUrl()}/restablecer#${signPasswordReset(user.id, user.passwordHash)}`;
  const mail = {
    to: user.email,
    subject: "Cambia tu contraseña de Intellixy",
    html: `<div style="font-family:Arial,sans-serif;color:#37192c;max-width:440px;margin:0 auto;padding:24px">
  <p style="font-size:20px;font-weight:bold;margin:0 0 16px">Intellixy</p>
  <p>Hola, ${escapeHtml(user.name)}:</p>
  <p>Pediste cambiar tu contraseña. El enlace vence en 30 minutos.</p>
  <p style="margin:24px 0"><a href="${link}" style="background:#37192c;color:#fef8f0;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">Elegir contraseña nueva</a></p>
  <p style="font-size:13px;color:#6f5a68">Si no fuiste tú, ignora este correo: tu contraseña sigue igual.</p>
</div>`,
  };
  try {
    await sendEmail(mail);
  } catch (err) {
    // Un correo que no salió no gasta el tope del día.
    await refundUsage(usageEventId).catch(() => {});
    throw err;
  }
}

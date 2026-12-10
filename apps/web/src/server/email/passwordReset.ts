import { eq, sql } from "drizzle-orm";
import { signPasswordReset } from "../auth/jwt";
import { db } from "../db/client";
import { users } from "../db/schema";
import { countUsageLastDay, recordUsage, refundUsage } from "../usage";
import { sendEmail } from "./send";
import { appUrl, emailHtml } from "./template";

/** Tope de correos de recuperación por cuenta al día, para que nadie use la app para llenarle la bandeja a otro. */
const MAX_PER_DAY = 3;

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
    html: emailHtml({
      greeting: `Hola, ${user.name}:`,
      text: "Pediste cambiar tu contraseña. El enlace vence en 30 minutos.",
      button: { label: "Elegir contraseña nueva", href: link },
      note: "Si no fuiste tú, ignora este correo: tu contraseña sigue igual.",
    }),
  };
  try {
    await sendEmail(mail);
  } catch (err) {
    // Un correo que no salió no gasta el tope del día.
    await refundUsage(usageEventId).catch(() => {});
    throw err;
  }
}

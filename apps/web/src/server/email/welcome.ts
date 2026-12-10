import { sendEmail } from "./send";
import { appUrl, emailHtml } from "./template";

/**
 * Cualquiera puede registrarse con el correo de otra persona y escribir lo que quiera como nombre.
 * Por eso solo se usa la primera palabra, y se omite si parece un enlace.
 */
function greeting(name: string): string {
  const first = name.trim().split(/\s+/)[0]?.slice(0, 30);
  return first && !/[./:@]/.test(first) ? `Hola, ${first}:` : "Hola:";
}

/** Confirma a quien acaba de registrarse que su cuenta quedó creada. */
export async function sendWelcome(user: { name: string; email: string }): Promise<void> {
  await sendEmail({
    to: user.email,
    subject: "Te damos la bienvenida a Intellixy",
    html: emailHtml({
      greeting: greeting(user.name),
      text: "Tu cuenta ya está creada. Para empezar, crea una materia y sube tus apuntes: con ellos puedes repasar con tarjetas, practicar con preguntas y resolver dudas con el tutor.",
      button: { label: "Entrar a Intellixy", href: appUrl() },
      note: "Si no creaste esta cuenta, puedes ignorar este correo.",
    }),
  });
}

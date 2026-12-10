/**
 * Envío de correos con Brevo: BREVO_API_KEY es la clave de su API y EMAIL_FROM un remitente verificado en
 * esa cuenta. Único lugar que sabe qué servicio se usa.
 */
export function emailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(mail: { to: string; subject: string; html: string }): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY!, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Intellixy", email: process.env.EMAIL_FROM },
      to: [{ email: mail.to }],
      subject: mail.subject,
      htmlContent: mail.html,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  // La respuesta dice la causa (clave mala, remitente sin verificar, IP bloqueada): queda en los registros.
  if (!res.ok) throw new Error(`Brevo respondió ${res.status}: ${await res.text()}`);
}

/**
 * La dirección pública de la app. Nunca se saca de la petición: alguien podría falsificarla y hacer que
 * el enlace del correo apunte a su propio sitio.
 */
export function appUrl(): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return process.env.NODE_ENV === "production" ? "https://intellixy-web.vercel.app" : "http://localhost:3000";
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** El mismo diseño para todos los correos: saludo, un texto, un botón y una nota pequeña. */
export function emailHtml(content: {
  greeting: string;
  text: string;
  button: { label: string; href: string };
  note: string;
}): string {
  return `<div style="font-family:Arial,sans-serif;color:#37192c;max-width:440px;margin:0 auto;padding:24px">
  <p style="font-size:20px;font-weight:bold;margin:0 0 16px">Intellixy</p>
  <p>${escapeHtml(content.greeting)}</p>
  <p>${escapeHtml(content.text)}</p>
  <p style="margin:24px 0"><a href="${content.button.href}" style="background:#37192c;color:#fef8f0;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">${escapeHtml(content.button.label)}</a></p>
  <p style="font-size:13px;color:#6f5a68">${escapeHtml(content.note)}</p>
</div>`;
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { apiFetch, errorMessage } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch("/auth/forgot", { method: "POST", body: JSON.stringify({ email }) });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, "Algo salió mal, inténtalo de nuevo"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <Logo className="mx-auto h-10" />
        {sent ? (
          <div role="status">
            <h1 className="mt-6 font-display text-2xl font-semibold">Revisa tu correo</h1>
            <p className="mt-2 text-sm">
              Si hay una cuenta con <strong className="break-all">{email}</strong>, te enviamos un enlace para cambiar la
              contraseña. Vence en 30 minutos.
            </p>
            <p className="mt-2 text-sm text-ciruela/60">¿No lo ves? Mira en la carpeta de spam.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h1 className="mt-6 font-display text-2xl font-semibold">¿Olvidaste tu contraseña?</h1>
            <p className="mt-1 text-sm text-ciruela/60">Escribe tu email y te mandamos un enlace para elegir otra.</p>
            <label className="mt-6 block text-sm font-medium">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-ciruela/15 px-3 py-2 outline-none focus:border-turquesa"
              />
            </label>
            {error && (
              <p role="alert" className="mt-4 text-sm text-wine">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-full bg-ciruela py-2.5 font-medium text-oat transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Enviando..." : "Enviar enlace"}
            </button>
          </form>
        )}
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="font-medium text-teal-deep">
            Volver a iniciar sesión
          </Link>
        </p>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { PasswordInput } from "@/components/PasswordInput";
import { apiFetch, ApiError, errorMessage, setToken } from "@/lib/api";

/** Donde lleva el enlace del correo: se elige la contraseña nueva y se entra de una vez. */
export default function ResetPasswordPage() {
  const router = useRouter();
  // null mientras no se ha leído la dirección; "" si el enlace llegó sin token.
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setResetToken(window.location.hash.slice(1)), 0);
    return () => clearTimeout(timer);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ token?: string }>("/auth/reset", {
        method: "POST",
        body: JSON.stringify({ token: resetToken, password }),
      });
      if (data.token) setToken(data.token);
      router.push("/");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.code === "INVALID_RESET") setExpired(true);
      else setError(errorMessage(err, "Algo salió mal, inténtalo de nuevo"));
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <Logo className="mx-auto h-10" />
        {expired || resetToken === "" ? (
          <div role="alert">
            <h1 className="mt-6 font-display text-2xl font-semibold">Este enlace ya no sirve</h1>
            <p className="mt-2 text-sm">Los enlaces vencen a los 30 minutos y solo se pueden usar una vez.</p>
            <Link
              href="/olvide"
              className="mt-6 block w-full rounded-full bg-ciruela py-2.5 text-center font-medium text-oat transition-opacity hover:opacity-90"
            >
              Pedir uno nuevo
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h1 className="mt-6 font-display text-2xl font-semibold">Elige tu contraseña nueva</h1>
            <PasswordInput
              label="Contraseña nueva"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              minLength={8}
              className="mt-6"
            />
            <p className="mt-1 text-xs text-ciruela/50">Mínimo 8 caracteres</p>
            {error && (
              <p role="alert" className="mt-4 text-sm text-wine">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading || resetToken === null}
              className="mt-6 w-full rounded-full bg-ciruela py-2.5 font-medium text-oat transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Guardando..." : "Guardar y entrar"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

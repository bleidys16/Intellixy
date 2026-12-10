"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { PasswordInput } from "@/components/PasswordInput";
import { apiFetch, ApiError, setToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<{ token?: string }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      if (data.token) setToken(data.token);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Algo salió mal, inténtalo de nuevo");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm"
      >
        <Logo className="mx-auto h-10" />
        <h1 className="mt-6 font-display text-2xl font-semibold">Iniciar sesión</h1>
        <p className="mt-1 text-sm text-ciruela/60">Tu material. Tu aprendizaje.</p>

        <label className="mt-6 block text-sm font-medium">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-ciruela/15 px-3 py-2 outline-none focus:border-turquesa"
          />
        </label>

        <PasswordInput label="Contraseña" value={password} onChange={setPassword} autoComplete="current-password" />
        <p className="mt-2 text-right text-sm">
          <Link href="/olvide" className="font-medium text-teal-deep hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </p>

        {error && (
          <div className="mt-4 text-sm text-wine">
            <p>{error}</p>
            <Link href="/register" className="mt-1 block font-medium text-teal-deep hover:underline">
              ¿No tienes cuenta? Crea una →
            </Link>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-full bg-ciruela py-2.5 font-medium text-oat transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Entrando..." : "Entrar"}
        </button>

        <p className="mt-4 text-center text-sm text-ciruela/60">
          ¿No tienes cuenta?{" "}
          <Link href="/register" className="font-medium text-teal-deep">
            Regístrate
          </Link>
        </p>
      </form>
    </div>
  );
}

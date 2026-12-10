"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { InstallHelp } from "@/components/InstallHelp";
import { apiFetch, clearToken } from "@/lib/api";
import { promptInstall, useCanInstall } from "@/lib/install";
import type { User } from "@/lib/types";

/** Avatar con inicial del nombre; al abrirlo muestra nombre, email, instalar la app y cerrar sesión. */
export function ProfileMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const canInstall = useCanInstall();
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  async function handleInstall() {
    setOpen(false);
    if (!(await promptInstall())) setShowInstallHelp(true);
  }

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleLogout() {
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => {});
    clearToken();
    router.push("/login");
    router.refresh();
  }

  const initial = user.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Cuenta de ${user.name}`}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-ciruela text-sm font-semibold text-oat transition-opacity hover:opacity-90"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-20 w-56 rounded-xl bg-white p-2 shadow-lg ring-1 ring-ciruela/10"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-ciruela/60">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-ciruela/10" />
          {canInstall && (
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleInstall()}
              className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-ciruela/5"
            >
              Instalar en tu celular
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleLogout()}
            className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-wine hover:bg-wine/5"
          >
            Cerrar sesión
          </button>
        </div>
      )}
      {showInstallHelp && <InstallHelp onClose={() => setShowInstallHelp(false)} />}
    </div>
  );
}

"use client";

import { useEffect } from "react";

interface Props {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: "small" | "wide";
}

/** Diálogo centrado sobre fondo oscurecido; Escape o click afuera cierran. */
export function Modal({ title, onClose, children, size = "small" }: Props) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-ciruela/30 backdrop-blur-[1px]" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-lg ${size === "wide" ? "max-w-2xl" : "max-w-sm"}`}
      >
        <p className="font-display text-lg font-semibold">{title}</p>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

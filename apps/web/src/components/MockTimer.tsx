"use client";

import { useEffect, useState } from "react";

/** Cuenta atrás del simulacro. Avisa una sola vez cuando llega a cero. */
export function MockTimer({ deadline, onTimeUp }: { deadline: number; onTimeUp: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const over = left === 0;

  useEffect(() => {
    if (over) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [over]);

  useEffect(() => {
    if (!over) return;
    const timer = window.setTimeout(onTimeUp, 0);
    return () => window.clearTimeout(timer);
  }, [over, onTimeUp]);

  return (
    <span
      role="timer"
      aria-label="Tiempo restante"
      className={`rounded-full px-3 py-1 font-display text-base font-semibold tabular-nums ${
        left <= 60 ? "bg-wine text-white" : "bg-ciruela text-oat"
      }`}
    >
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </span>
  );
}

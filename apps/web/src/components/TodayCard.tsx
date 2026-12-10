"use client";

import Link from "next/link";
import { useState } from "react";
import { ReviewPicker } from "@/components/ReviewPicker";
import { Sparkle } from "@/components/Sparkle";
import { subjectFolderClasses } from "@/lib/subjectColors";
import type { Subject } from "@/lib/types";

const MAX_CHIPS = 4;
const BUTTON =
  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-ciruela px-5 text-sm font-semibold text-oat transition-transform hover:-translate-y-0.5";

/** Las tarjetas que tocan hoy, sobre dos hojas de color desacomodadas. */
export function TodayCard({ subjects }: { subjects: Subject[] }) {
  const [picking, setPicking] = useState(false);
  const due = subjects
    .map((s) => ({ subject: s, count: s.summary?.dueCards ?? 0 }))
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count);
  const total = due.reduce((sum, d) => sum + d.count, 0);
  const rest = due.length - MAX_CHIPS;

  return (
    <div className="group relative">
      <span
        aria-hidden
        className="absolute inset-0 rotate-[1.2deg] rounded-[20px] bg-folder-purple transition-transform duration-300 group-hover:rotate-[1.9deg]"
      />
      <span
        aria-hidden
        className="absolute inset-0 -rotate-[0.8deg] rounded-[20px] bg-folder-blue transition-transform duration-300 group-hover:-rotate-[1.4deg]"
      />
      <div className="relative flex flex-col gap-4 rounded-[20px] border-[1.5px] border-ciruela bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        {total === 0 ? (
          <div className="flex items-center gap-3">
            <Sparkle className="h-6 w-6 shrink-0 text-teal-deep" />
            <div>
              <p className="font-display text-xl font-semibold">Nada pendiente por hoy</p>
              <p className="text-sm text-ciruela/60">Cuando toque repasar tarjetas, aparecerán aquí.</p>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="font-display text-2xl font-semibold">
                {total} {total === 1 ? "tarjeta" : "tarjetas"} para hoy
              </p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ciruela/70">
                {due.slice(0, MAX_CHIPS).map(({ subject, count }) => (
                  <li key={subject.id}>
                    <Link href={`/subjects/${subject.id}/flashcards`} className="flex items-center gap-1.5 py-1 hover:text-ciruela hover:underline">
                      <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${subjectFolderClasses(subject.color).back}`} />
                      {count} de {subject.name}
                    </Link>
                  </li>
                ))}
                {rest > 0 && <li className="py-1">y {rest} más</li>}
              </ul>
            </div>
            {/* Con una sola materia pendiente no hay nada que elegir. */}
            {due.length === 1 ? (
              <Link href={`/subjects/${due[0].subject.id}/flashcards`} className={BUTTON}>
                Repasar ahora
              </Link>
            ) : (
              <button type="button" onClick={() => setPicking(true)} className={BUTTON}>
                Repasar ahora
              </button>
            )}
          </>
        )}
      </div>
      {picking && <ReviewPicker subjects={subjects} onClose={() => setPicking(false)} />}
    </div>
  );
}

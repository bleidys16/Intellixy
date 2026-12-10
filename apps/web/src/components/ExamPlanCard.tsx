"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, apiFetch } from "@/lib/api";
import { dayKey, daysBetween, examDay, longDay } from "@/lib/dates";
import { MOCK_QUESTIONS, startMockExam } from "@/lib/mockExam";
import type { ExamPlanTopic, QuizAttempt, Subject } from "@/lib/types";
import { useExamPlan } from "@/lib/useExamPlan";

const TOPIC_QUIZ_SIZE = 10;

function headline(left: number): string {
  if (left === 0) return "El examen es hoy";
  if (left === 1) return "El examen es mañana";
  return `Faltan ${left} días`;
}

/** "Faltan 5 días, hoy repasa estos dos temas", y el simulacro con reloj cuando el examen está encima. */
export function ExamPlanCard({ subject }: { subject: Subject }) {
  const router = useRouter();
  const today = dayKey(new Date());
  const day = subject.examDate ? examDay(subject.examDate) : null;
  const upcoming = day !== null && day >= today;
  const { plan, failed, reload } = useExamPlan(upcoming ? subject.id : null);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!upcoming) return null;
  const left = daysBetween(today, day);

  async function start(what: string, create: () => Promise<string>) {
    setStarting(what);
    setError(null);
    try {
      const attemptId = await create();
      router.push(`/subjects/${subject.id}/quiz/${attemptId}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo empezar. Inténtalo de nuevo");
      setStarting(null);
    }
  }

  const practice = (topic: ExamPlanTopic) =>
    start(topic.id, async () => {
      const { attempt } = await apiFetch<{ attempt: QuizAttempt }>(`/subjects/${subject.id}/quizzes`, {
        method: "POST",
        body: JSON.stringify({ topicId: topic.id, count: TOPIC_QUIZ_SIZE }),
      });
      return attempt.id;
    });

  const mock = () => start("simulacro", () => startMockExam(subject.id));
  const mockSize = Math.min(MOCK_QUESTIONS, plan?.questionCount ?? 0);
  const topicAction =
    "inline-flex min-h-9 shrink-0 items-center rounded-full bg-ciruela px-4 text-sm font-semibold text-oat transition-opacity hover:opacity-90 disabled:opacity-40";

  return (
    <section aria-label="Plan para el examen" className="mt-4 rounded-2xl bg-note-lime p-4 sm:p-5">
      <p className="text-xs font-bold uppercase tracking-wide text-ciruela/60">Plan para el examen · {longDay(day)}</p>
      <h2 className="mt-1 font-display text-2xl font-semibold">{headline(left)}</h2>

      {failed ? (
        <p className="mt-2 text-sm">
          No pudimos armar el plan.{" "}
          <button type="button" onClick={reload} className="font-semibold underline underline-offset-4">
            Reintentar
          </button>
        </p>
      ) : !plan ? (
        <p className="mt-2 text-sm text-ciruela/60">Armando tu plan…</p>
      ) : plan.topics.length === 0 ? (
        <p className="mt-2 text-sm">Genera preguntas o tarjetas de tus materiales y aquí verás qué repasar cada día.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-ciruela/70">
            {plan.topics.length === 1 ? "Hoy repasa este tema:" : "Hoy repasa estos dos temas:"}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {plan.topics.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl bg-white/80 px-3 py-2.5">
                <span
                  aria-hidden
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-[1.5px] text-xs font-bold ${
                    t.doneToday ? "border-teal-deep bg-teal-deep text-white" : "border-ciruela/30"
                  }`}
                >
                  {t.doneToday ? "✓" : ""}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{t.name}</span>
                  <span className="block text-xs text-ciruela/60">
                    {t.doneToday
                      ? "Ya lo repasaste hoy"
                      : t.mastery !== null
                        ? `Vas en ${Math.round(t.mastery * 100)}% de dominio`
                        : "Aún no lo has practicado lo suficiente"}
                  </span>
                </span>
                {t.questionCount > 0 ? (
                  <button type="button" onClick={() => void practice(t)} disabled={starting !== null} className={topicAction}>
                    {starting === t.id ? "Abriendo…" : "Practicar"}
                  </button>
                ) : (
                  <Link href={`/subjects/${subject.id}/flashcards`} className={topicAction}>
                    Tarjetas
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {plan && mockSize > 0 && (
        <div className="mt-3 border-t border-ciruela/15 pt-3">
          {left <= 1 ? (
            <>
              <p className="text-sm">
                Ponte a prueba como en el examen: {mockSize} preguntas en {mockSize} minutos, sin ver las respuestas
                hasta el final.
              </p>
              <button
                type="button"
                onClick={() => void mock()}
                disabled={starting !== null}
                className="mt-2 min-h-11 w-full rounded-full bg-turquesa px-5 text-sm font-semibold text-ciruela transition-opacity hover:opacity-90 disabled:opacity-40 sm:w-auto"
              >
                {starting === "simulacro" ? "Preparando…" : "Empezar simulacro con reloj"}
              </button>
            </>
          ) : (
            <p className="text-sm text-ciruela/70">
              El día antes te toca un simulacro con reloj.{" "}
              <button
                type="button"
                onClick={() => void mock()}
                disabled={starting !== null}
                className="font-semibold text-ciruela underline underline-offset-4 disabled:opacity-40"
              >
                {starting === "simulacro" ? "Preparando…" : "Hacer uno ahora"}
              </button>
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-wine">
          {error}
        </p>
      )}
    </section>
  );
}

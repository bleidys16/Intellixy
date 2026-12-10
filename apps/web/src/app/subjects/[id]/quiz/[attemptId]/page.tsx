"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackLink } from "@/components/BackLink";
import { ExplainButton } from "@/components/ExplainButton";
import { MockTimer } from "@/components/MockTimer";
import { TopNav } from "@/components/TopNav";
import { ProgressBar } from "@/components/ProgressBar";
import { apiFetch, ApiError, errorMessage, isNotFound } from "@/lib/api";
import { FullPageStatus } from "@/components/FullPageStatus";
import { mockDeadline } from "@/lib/mockExam";
import { useSession } from "@/lib/useSession";
import type { OptionLetter, QuizAnswerResponse, QuizAttempt, QuizItem, QuizResult } from "@/lib/types";

const LETTERS: OptionLetter[] = ["a", "b", "c", "d"];

function sourceLabel(item: QuizItem, result: QuizResult): string {
  // En texto pegado no hay páginas: solo se nombra el material.
  return item.question.material.type === "pdf"
    ? `${result.source.materialName}, p. ${result.source.page}`
    : result.source.materialName;
}

function Source({ item, result }: { item: QuizItem; result: QuizResult }) {
  return (
    <p className="border-l-2 border-turquesa pl-3 text-xs italic text-ciruela/70">
      “{result.source.quote}”
      <span className="mt-1 block font-medium not-italic">Fuente: {sourceLabel(item, result)}</span>
    </p>
  );
}

export default function QuizPage() {
  const { id, attemptId } = useParams<{ id: string; attemptId: string }>();
  const { user, loading, error: sessionError, retry: retrySession } = useSession();
  const router = useRouter();

  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [items, setItems] = useState<QuizItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Fallo al cargar (red, servidor): se muestra con "Reintentar". `reloadKey` vuelve a lanzar la carga.
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  function reload() {
    setLoadError(null);
    setReloadKey((n) => n + 1);
  }

  // Si el intento es un simulacro: hay reloj y las respuestas no se muestran hasta el final.
  const [deadline] = useState(() => mockDeadline(attemptId));
  const isMock = deadline !== null;
  const [timeUpError, setTimeUpError] = useState(false);

  const shownAt = useRef(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const ready = items !== null;

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    // Ignora la respuesta de una carga anterior (React ejecuta el efecto dos veces en desarrollo): si llegara
    // tarde, volvería a la primera pregunta sin responder en plena partida.
    let cancelled = false;
    apiFetch<{ attempt: QuizAttempt; items: QuizItem[] }>(`/subjects/${id}/quizzes/${attemptId}`)
      .then((data) => {
        if (cancelled) return;
        setAttempt(data.attempt);
        setItems(data.items);
        // Se retoma en la primera pregunta sin responder; si no queda ninguna o ya se entregó, van los resultados.
        const first = data.items.findIndex((i) => !i.answered);
        if (first === -1 || data.attempt.status === "terminado") setShowResults(true);
        else setIndex(first);
      })
      .catch((err) => {
        if (cancelled) return;
        // Si el intento no existe se vuelve a la materia; cualquier otro fallo se muestra para reintentar.
        if (isNotFound(err)) router.push(`/subjects/${id}`);
        else setLoadError(errorMessage(err, "No pudimos cargar el quiz"));
      });
    return () => {
      cancelled = true;
    };
  }, [user, id, attemptId, router, reloadKey]);

  // El tiempo por pregunta se mide desde que aparece en pantalla.
  useEffect(() => {
    shownAt.current = performance.now();
  }, [index, ready]);

  const current = items?.[index];
  const currentResult = current?.result ?? null;

  // Al responder, el foco pasa a "Siguiente": se puede avanzar solo con el teclado.
  useEffect(() => {
    if (currentResult) nextRef.current?.focus();
  }, [currentResult]);

  async function answer(letter: OptionLetter, clickedAt: number) {
    if (!current || current.answered || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const seconds = Math.max(0, Math.round((clickedAt - shownAt.current) / 1000));
      const res = await apiFetch<QuizAnswerResponse>(`/subjects/${id}/quizzes/${attemptId}/answers`, {
        method: "POST",
        body: JSON.stringify({ questionId: current.question.id, answer: letter, seconds }),
      });
      setItems((prev) =>
        prev?.map((i) => (i.position === current.position ? { ...i, answered: true, result: res.result } : i)) ?? prev,
      );
      setAttempt(res.attempt);
      if (isMock) next();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo guardar la respuesta. Inténtalo de nuevo");
    } finally {
      setSubmitting(false);
    }
  }

  /** Se acabó el tiempo: se entrega como esté. */
  const timeUp = useCallback(async () => {
    setTimeUpError(false);
    try {
      const data = await apiFetch<{ attempt: QuizAttempt; items: QuizItem[] }>(
        `/subjects/${id}/quizzes/${attemptId}/finish`,
        { method: "POST" },
      );
      setAttempt(data.attempt);
      setItems(data.items);
      setShowResults(true);
    } catch {
      setTimeUpError(true);
    }
  }, [id, attemptId]);

  function next() {
    if (!items) return;
    if (index < items.length - 1) setIndex(index + 1);
    else setShowResults(true);
  }

  if (loading || !user || !items || !attempt) {
    return (
      <FullPageStatus
        error={sessionError ?? loadError}
        onRetry={sessionError ? retrySession : reload}
        backHref={`/subjects/${id}`}
        backLabel="Volver a la materia"
      />
    );
  }

  const back = <BackLink href={`/subjects/${id}`}>Volver a la materia</BackLink>;

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col">
        <TopNav user={user} />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-10 sm:py-8">
          {back}
          <p className="mt-6 text-ciruela/70">
            Este intento ya no tiene preguntas: se borró el material del que salían.
          </p>
        </main>
      </div>
    );
  }

  if (showResults) {
    return <Results user={user} subjectId={id} attempt={attempt} items={items} isMock={isMock} />;
  }

  const answeredCount = items.filter((i) => i.answered).length;
  const isLast = index === items.length - 1;

  return (
    <div className="flex flex-1 flex-col">
      <TopNav user={user} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between gap-3">
          <BackLink href={`/subjects/${id}`}>Salir</BackLink>
          <span className="text-sm text-ciruela/60">
            {isMock && "Simulacro · "}Pregunta {index + 1} de {items.length}
          </span>
          {deadline !== null && <MockTimer deadline={deadline} onTimeUp={timeUp} />}
        </div>
        <ProgressBar value={answeredCount} max={items.length} label="Progreso del quiz" className="mt-3" />

        {timeUpError && (
          <p role="alert" className="mt-4 rounded-xl bg-wine/10 px-4 py-3 text-sm text-wine">
            Se acabó el tiempo, pero no pudimos entregar el simulacro.{" "}
            <button type="button" onClick={() => void timeUp()} className="font-semibold underline underline-offset-4">
              Reintentar
            </button>
          </p>
        )}

        {current && (
          <>
            <section className="mt-6 rounded-2xl bg-white p-4 shadow-sm sm:p-6">
              <span className="rounded-full bg-card-lime px-2.5 py-0.5 text-xs font-medium">
                {current.question.topic.name}
              </span>
              <h1 className="mt-3 font-display text-xl font-semibold leading-snug">{current.question.prompt}</h1>

              <ul className="mt-5 flex flex-col gap-2.5">
                {LETTERS.map((letter) => {
                  const result = isMock ? null : current.result;
                  const isCorrectOption = result?.correctOption === letter;
                  const isWrongPick = result !== null && result.givenAnswer === letter && !isCorrectOption;
                  const state = isCorrectOption
                    ? "border-teal-deep bg-teal-deep/10 text-teal-deep"
                    : isWrongPick
                      ? "border-wine bg-wine/10 text-wine"
                      : result
                        ? "border-transparent bg-ciruela/5 text-ciruela/50"
                        : "border-ciruela/15 bg-white hover:border-turquesa";
                  return (
                    <li key={letter}>
                      <button
                        type="button"
                        onClick={(e) => void answer(letter, e.timeStamp)}
                        disabled={current.answered || submitting}
                        className={`flex min-h-12 w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left text-[15px] transition-colors disabled:cursor-default ${state}`}
                      >
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ciruela/10 text-xs font-semibold">
                          {isCorrectOption ? "✓" : isWrongPick ? "✗" : letter.toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">{current.question.options[letter]}</span>
                        {isCorrectOption && <span className="sr-only">(respuesta correcta)</span>}
                        {isWrongPick && <span className="sr-only">(tu respuesta, incorrecta)</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-wine/10 px-4 py-3 text-sm text-wine">
                {error}
              </p>
            )}

            {!isMock && current.result && (
              <section
                role="status"
                className={`mt-4 rounded-2xl p-4 sm:p-5 ${current.result.isCorrect ? "bg-teal-deep/10" : "bg-wine/10"}`}
              >
                <p className={`font-semibold ${current.result.isCorrect ? "text-teal-deep" : "text-wine"}`}>
                  {current.result.isCorrect
                    ? "¡Correcto!"
                    : `Incorrecto. La respuesta correcta era la ${current.result.correctOption.toUpperCase()}.`}
                </p>
                <p className="mt-2 text-sm">{current.result.explanation}</p>
                <div className="mt-3">
                  <Source item={current} result={current.result} />
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <button
                    ref={nextRef}
                    type="button"
                    onClick={next}
                    className="min-h-11 w-full rounded-full bg-ciruela px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:w-auto"
                  >
                    {isLast ? "Ver resultados" : "Siguiente"}
                  </button>
                  {!current.result.isCorrect && (
                    <ExplainButton key={current.question.id} subjectId={id} item={current} />
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Results({
  user,
  subjectId,
  attempt,
  items,
  isMock,
}: {
  user: NonNullable<ReturnType<typeof useSession>["user"]>;
  subjectId: string;
  attempt: QuizAttempt;
  items: QuizItem[];
  isMock: boolean;
}) {
  const total = items.length;
  const score = attempt.score ?? items.filter((i) => i.result?.isCorrect).length;
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;
  const title = percent >= 80 ? "¡Excelente!" : percent >= 50 ? "Buen avance" : "Sigue practicando";

  const byTopic = new Map<string, { name: string; ok: number; total: number }>();
  for (const i of items) {
    const t = byTopic.get(i.question.topic.id) ?? { name: i.question.topic.name, ok: 0, total: 0 };
    t.total++;
    if (i.result?.isCorrect) t.ok++;
    byTopic.set(i.question.topic.id, t);
  }
  // Los temas más flojos primero: es lo que conviene repasar.
  const topics = [...byTopic.values()].sort((a, b) => a.ok / a.total - b.ok / b.total);
  const missed = items.filter((i) => i.result && !i.result.isCorrect);
  const unanswered = items.filter((i) => !i.result).length;

  return (
    <div className="flex flex-1 flex-col">
      <TopNav user={user} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-10 sm:py-8">
        <BackLink href={`/subjects/${subjectId}`}>Volver a la materia</BackLink>

        <section className="mt-4 rounded-2xl bg-white p-5 text-center shadow-sm sm:p-8">
          {isMock && (
            <p className="text-xs font-bold uppercase tracking-wide text-ciruela/60">Simulacro entregado</p>
          )}
          <p className="font-display text-xl font-semibold">{title}</p>
          <p className="mt-2 font-display text-5xl font-semibold text-ciruela">
            {score}
            <span className="text-ciruela/40">/{total}</span>
          </p>
          <p className="mt-1 text-sm text-ciruela/60">
            {percent}% de respuestas correctas
            {unanswered > 0 && ` · ${unanswered} sin responder`}
          </p>
          <Link
            href={`/subjects/${subjectId}#practicar`}
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-turquesa px-5 text-sm font-semibold text-ciruela transition-opacity hover:opacity-90"
          >
            Hacer otro quiz
          </Link>
        </section>

        {topics.length > 1 && (
          <section className="mt-6">
            <h2 className="font-display text-lg font-semibold">Por tema</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {topics.map((t) => {
                const pct = Math.round((t.ok / t.total) * 100);
                return (
                  <li key={t.name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium">{t.name}</span>
                      <span className="shrink-0 text-ciruela/60">
                        {t.ok}/{t.total}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-ciruela/10">
                      <div
                        className={`h-full rounded-full ${pct >= 50 ? "bg-teal-deep" : "bg-wine"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {missed.length > 0 && (
          <section className="mt-8">
            <h2 className="font-display text-lg font-semibold">
              Para repasar ({missed.length})
            </h2>
            <ul className="mt-3 flex flex-col gap-4">
              {missed.map((i) => {
                const r = i.result!;
                return (
                  <li key={i.question.id} className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
                    <span className="rounded-full bg-card-lime px-2.5 py-0.5 text-xs font-medium">
                      {i.question.topic.name}
                    </span>
                    <p className="mt-2 font-medium">{i.question.prompt}</p>
                    <p className="mt-3 rounded-lg bg-wine/10 px-3 py-2 text-sm text-wine">
                      ✗ Tu respuesta: {r.givenAnswer?.toUpperCase()}) {r.givenAnswer && i.question.options[r.givenAnswer]}
                    </p>
                    <p className="mt-2 rounded-lg bg-teal-deep/10 px-3 py-2 text-sm font-medium text-teal-deep">
                      ✓ Correcta: {r.correctOption.toUpperCase()}) {i.question.options[r.correctOption]}
                    </p>
                    <p className="mt-3 text-sm text-ciruela/70">{r.explanation}</p>
                    <div className="mt-3">
                      <Source item={i} result={r} />
                    </div>
                    <div className="mt-4">
                      <ExplainButton subjectId={subjectId} item={i} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {missed.length === 0 && unanswered === 0 && (
          <p className="mt-6 rounded-xl bg-yuzu/50 px-4 py-3 text-sm">
            ¡No fallaste ninguna! Prueba con otro material o con más preguntas.
          </p>
        )}
      </main>
    </div>
  );
}

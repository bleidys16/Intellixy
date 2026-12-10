/**
 * Simulacro: un quiz de toda la materia con reloj y sin ver las respuestas hasta el final.
 * La hora límite se guarda en este dispositivo.
 */
import { apiFetch } from "@/lib/api";
import type { QuizAttempt } from "@/lib/types";

export const MOCK_QUESTIONS = 20;
export const SECONDS_PER_QUESTION = 60;

const key = (attemptId: string) => `intellixy:simulacro:${attemptId}`;

/** Crea el intento y arranca el reloj. Devuelve el id para abrirlo. */
export async function startMockExam(subjectId: string): Promise<string> {
  const { attempt } = await apiFetch<{ attempt: QuizAttempt }>(`/subjects/${subjectId}/quizzes`, {
    method: "POST",
    body: JSON.stringify({ count: MOCK_QUESTIONS }),
  });
  try {
    localStorage.setItem(key(attempt.id), String(Date.now() + attempt.total * SECONDS_PER_QUESTION * 1000));
  } catch {
    // Sin almacenamiento se hace como un quiz normal, sin reloj.
  }
  return attempt.id;
}

/** Hora límite (ms) si ese intento es un simulacro; si no, null. */
export function mockDeadline(attemptId: string): number | null {
  try {
    const value = Number(localStorage.getItem(key(attemptId)));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
}

import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "../db/client";
import { attemptAnswers, flashcardReviews, flashcards, questions, quizAttempts, topics } from "../db/schema";
import { type Evidence, masteryOf, MIN_EVIDENCE, reviewScore } from "./mastery";

const TOPICS_PER_DAY = 2;
/** Cuánto "urge" un tema del que todavía no se sabe nada (en la misma escala que 1 - dominio). */
const UNKNOWN_NEED = 0.7;
/** Cada día sin tocar un tema lo sube un poco en la lista, hasta una semana: así los temas van rotando. */
const STALE_BONUS_PER_DAY = 0.05;
const MAX_STALE_DAYS = 7;

export interface PlanTopic {
  id: string;
  name: string;
  /** De 0 a 1, o null si aún faltan respuestas para medirlo. */
  mastery: number | null;
  questionCount: number;
  cardCount: number;
  /** Ya respondió una pregunta o repasó una tarjeta de este tema hoy. */
  doneToday: boolean;
}

export interface ExamPlan {
  topics: PlanTopic[];
  /** Preguntas disponibles en toda la materia, para el simulacro. */
  questionCount: number;
}

function urgency(evidence: Evidence[], now: Date): number {
  const mastery = masteryOf(evidence, now);
  // Con pocas respuestas el dominio todavía no es fiable: se mezcla con la urgencia de "no sé nada".
  const trust = Math.min(1, evidence.length / MIN_EVIDENCE);
  const need = mastery === null ? UNKNOWN_NEED : (1 - mastery) * trust + UNKNOWN_NEED * (1 - trust);
  const last = evidence.reduce((max, e) => Math.max(max, e.at.getTime()), 0);
  const staleDays = last === 0 ? MAX_STALE_DAYS : Math.min(MAX_STALE_DAYS, (now.getTime() - last) / 86_400_000);
  return need + staleDays * STALE_BONUS_PER_DAY;
}

/**
 * Qué temas de la materia repasar hoy. La elección solo mira lo anterior a hoy (en la zona del estudiante),
 * así no cambia a mitad del día a medida que practica: los temas quedan marcados como hechos.
 */
export async function examPlan(
  userId: string,
  subjectId: string,
  timeZone: string,
  now = new Date(),
): Promise<ExamPlan> {
  const [topicRows, answers, reviews, questionRows, cardRows] = await Promise.all([
    db.select({ id: topics.id, name: topics.name }).from(topics).where(eq(topics.subjectId, subjectId)),
    db
      .select({ topicId: questions.topicId, isCorrect: attemptAnswers.isCorrect, at: attemptAnswers.answeredAt })
      .from(attemptAnswers)
      .innerJoin(quizAttempts, eq(attemptAnswers.attemptId, quizAttempts.id))
      .innerJoin(questions, eq(attemptAnswers.questionId, questions.id))
      .where(
        and(eq(quizAttempts.subjectId, subjectId), eq(quizAttempts.userId, userId), isNotNull(attemptAnswers.answeredAt)),
      ),
    db
      .select({ topicId: flashcards.topicId, result: flashcardReviews.result, at: flashcardReviews.reviewedAt })
      .from(flashcardReviews)
      .innerJoin(flashcards, eq(flashcardReviews.flashcardId, flashcards.id))
      .where(eq(flashcards.subjectId, subjectId)),
    db.select({ topicId: questions.topicId }).from(questions).where(eq(questions.subjectId, subjectId)),
    db.select({ topicId: flashcards.topicId }).from(flashcards).where(eq(flashcards.subjectId, subjectId)),
  ]);

  const evidence = new Map<string, Evidence[]>();
  const push = (topicId: string, e: Evidence) => evidence.set(topicId, [...(evidence.get(topicId) ?? []), e]);
  for (const a of answers) push(a.topicId, { score: a.isCorrect ? 1 : 0, at: a.at! });
  for (const r of reviews) push(r.topicId, { score: reviewScore(r.result), at: r.at });

  const count = (rows: { topicId: string }[]) => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(r.topicId, (map.get(r.topicId) ?? 0) + 1);
    return map;
  };
  const questionsByTopic = count(questionRows);
  const cardsByTopic = count(cardRows);

  const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const today = dayFormat.format(now);

  const picked = topicRows
    // Un tema sin preguntas ni tarjetas no se puede repasar.
    .filter((t) => questionsByTopic.has(t.id) || cardsByTopic.has(t.id))
    .map((t) => {
      const all = evidence.get(t.id) ?? [];
      const before = all.filter((e) => dayFormat.format(e.at) < today);
      return {
        topic: {
          id: t.id,
          name: t.name,
          mastery: all.length >= MIN_EVIDENCE ? masteryOf(all, now) : null,
          questionCount: questionsByTopic.get(t.id) ?? 0,
          cardCount: cardsByTopic.get(t.id) ?? 0,
          doneToday: all.length > before.length,
        },
        urgency: urgency(before, now),
      };
    })
    .sort((a, b) => b.urgency - a.urgency || a.topic.name.localeCompare(b.topic.name))
    .slice(0, TOPICS_PER_DAY)
    .map((x) => x.topic);

  return { topics: picked, questionCount: questionRows.length };
}

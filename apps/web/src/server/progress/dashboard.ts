import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "../db/client";
import { attemptAnswers, flashcardReviews, flashcards, questions, quizAttempts, subjects, topics } from "../db/schema";
import { type Evidence, masteryOf, MIN_EVIDENCE, reviewScore, WEAK_BELOW } from "./mastery";

/** Cuánto historial se mira para el calendario y la racha. */
const HISTORY_DAYS = 400;

/**
 * Días (YYYY-MM-DD, en la zona horaria del estudiante) en los que respondió una pregunta o repasó una tarjeta.
 * Las columnas guardan UTC sin zona, de ahí el doble `at time zone`.
 */
export async function studiedDays(userId: string, timeZone: string, now = new Date()): Promise<string[]> {
  const since = new Date(now.getTime() - HISTORY_DAYS * 86_400_000).toISOString();
  const [answers, reviews] = await Promise.all([
    db
      .selectDistinct({
        day: sql<string>`to_char((${attemptAnswers.answeredAt} at time zone 'UTC') at time zone ${timeZone}, 'YYYY-MM-DD')`,
      })
      .from(attemptAnswers)
      .innerJoin(quizAttempts, eq(attemptAnswers.attemptId, quizAttempts.id))
      .where(
        and(
          eq(quizAttempts.userId, userId),
          isNotNull(attemptAnswers.answeredAt),
          sql`${attemptAnswers.answeredAt} >= ${since}`,
        ),
      ),
    db
      .selectDistinct({
        day: sql<string>`to_char((${flashcardReviews.reviewedAt} at time zone 'UTC') at time zone ${timeZone}, 'YYYY-MM-DD')`,
      })
      .from(flashcardReviews)
      .innerJoin(flashcards, eq(flashcardReviews.flashcardId, flashcards.id))
      .innerJoin(subjects, eq(flashcards.subjectId, subjects.id))
      .where(and(eq(subjects.userId, userId), sql`${flashcardReviews.reviewedAt} >= ${since}`)),
  ]);
  return [...new Set([...answers, ...reviews].map((r) => r.day))].sort();
}

export interface WeakTopic {
  subjectId: string;
  subjectName: string;
  topicName: string;
  /** De 0 a 1. */
  mastery: number;
}

/** El tema más flojo entre todas las materias, o null si ninguno está "débil" según las reglas de dominio. */
export async function weakestTopic(userId: string, now = new Date()): Promise<WeakTopic | null> {
  const columns = {
    topicId: topics.id,
    topicName: topics.name,
    subjectId: subjects.id,
    subjectName: subjects.name,
  };
  const [answers, reviews] = await Promise.all([
    db
      .select({ ...columns, isCorrect: attemptAnswers.isCorrect, at: attemptAnswers.answeredAt })
      .from(attemptAnswers)
      .innerJoin(quizAttempts, eq(attemptAnswers.attemptId, quizAttempts.id))
      .innerJoin(questions, eq(attemptAnswers.questionId, questions.id))
      .innerJoin(topics, eq(questions.topicId, topics.id))
      .innerJoin(subjects, eq(topics.subjectId, subjects.id))
      .where(and(eq(quizAttempts.userId, userId), eq(subjects.userId, userId), isNotNull(attemptAnswers.answeredAt))),
    db
      .select({ ...columns, result: flashcardReviews.result, at: flashcardReviews.reviewedAt })
      .from(flashcardReviews)
      .innerJoin(flashcards, eq(flashcardReviews.flashcardId, flashcards.id))
      .innerJoin(topics, eq(flashcards.topicId, topics.id))
      .innerJoin(subjects, eq(topics.subjectId, subjects.id))
      .where(eq(subjects.userId, userId)),
  ]);

  const byTopic = new Map<string, { topic: Omit<WeakTopic, "mastery">; evidence: Evidence[] }>();
  const push = (row: (typeof answers)[number] | (typeof reviews)[number], evidence: Evidence) => {
    const entry = byTopic.get(row.topicId);
    if (entry) entry.evidence.push(evidence);
    else {
      const { subjectId, subjectName, topicName } = row;
      byTopic.set(row.topicId, { topic: { subjectId, subjectName, topicName }, evidence: [evidence] });
    }
  };
  for (const a of answers) push(a, { score: a.isCorrect ? 1 : 0, at: a.at! });
  for (const r of reviews) push(r, { score: reviewScore(r.result), at: r.at });

  let weakest: WeakTopic | null = null;
  for (const { topic, evidence } of byTopic.values()) {
    if (evidence.length < MIN_EVIDENCE) continue;
    const mastery = masteryOf(evidence, now);
    if (mastery === null || mastery >= WEAK_BELOW) continue;
    if (!weakest || mastery < weakest.mastery) weakest = { ...topic, mastery };
  }
  return weakest;
}

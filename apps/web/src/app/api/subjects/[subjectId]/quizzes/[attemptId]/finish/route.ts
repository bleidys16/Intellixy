import { and, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/server/auth/middleware";
import { db } from "@/server/db/client";
import { attemptAnswers, quizAttempts } from "@/server/db/schema";
import { withRoute } from "@/server/http/safe";
import { getOwnedAttempt, loadItems, publicAttempt, toItem } from "../../_shared";

/**
 * Entrega un intento aunque queden preguntas sin responder (se acabó el tiempo del simulacro). Las que faltan
 * cuentan como no acertadas en la nota. Si ya estaba terminado, solo devuelve cómo quedó.
 */
export const POST = withRoute(
  async (request: NextRequest, { params }: { params: Promise<{ subjectId: string; attemptId: string }> }) => {
    const userId = requireAuth(request);
    const { subjectId, attemptId } = await params;
    const attempt = await getOwnedAttempt(subjectId, attemptId, userId);
    if (!attempt) {
      return NextResponse.json({ error: "Intento no encontrado" }, { status: 404 });
    }

    let current = attempt;
    if (attempt.status === "en_curso") {
      const [counts] = await db
        .select({ correct: sql<number>`count(*) filter (where ${attemptAnswers.isCorrect})::int` })
        .from(attemptAnswers)
        .where(eq(attemptAnswers.attemptId, attempt.id));
      const [finished] = await db
        .update(quizAttempts)
        .set({ status: "terminado", score: counts.correct, finishedAt: new Date() })
        .where(and(eq(quizAttempts.id, attempt.id), eq(quizAttempts.status, "en_curso")))
        .returning();
      // Si otra petición ya lo cerró, se lee su estado final.
      current = finished ?? (await getOwnedAttempt(attempt.subjectId, attempt.id, userId)) ?? attempt;
    }

    const items = (await loadItems(attempt.id)).map(toItem);
    return NextResponse.json({ attempt: publicAttempt(current), items });
  },
);

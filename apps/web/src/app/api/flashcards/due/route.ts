import { and, eq, inArray, lte } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getStats, loadCards, toCard } from "@/app/api/subjects/[subjectId]/flashcards/_shared";
import { requireAuth } from "@/server/auth/middleware";
import { db } from "@/server/db/client";
import { flashcards, subjects } from "@/server/db/schema";
import { withRoute } from "@/server/http/safe";

const DEFAULT_DUE_LIMIT = 20;
const MAX_DUE_LIMIT = 50;

/**
 * La cola de hoy de todas las materias: toma las más atrasadas y las devuelve revueltas, cada una
 * con su materia (para repasarla se usa la ruta de esa materia).
 */
export const GET = withRoute(async (request: NextRequest) => {
  const userId = requireAuth(request);
  const requested = Number(request.nextUrl.searchParams.get("limit"));
  const limit = Number.isInteger(requested) && requested > 0 ? Math.min(requested, MAX_DUE_LIMIT) : DEFAULT_DUE_LIMIT;

  const owned = await db
    .select({ id: subjects.id, name: subjects.name, color: subjects.color })
    .from(subjects)
    .where(eq(subjects.userId, userId));
  const ids = owned.map((s) => s.id);
  const byId = new Map(owned.map((s) => [s.id, s]));

  const [cards, stats] = await Promise.all([
    loadCards({
      where: and(inArray(flashcards.subjectId, ids), lte(flashcards.dueAt, new Date())),
      limit,
      oldestDueFirst: true,
    }),
    getStats(ids),
  ]);

  // Fisher-Yates: sin revolver saldrían casi siempre seguidas las de una misma materia.
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  return NextResponse.json({
    cards: cards.map((c) => ({ ...toCard(c), subject: byId.get(c.subjectId)! })),
    stats,
  });
});

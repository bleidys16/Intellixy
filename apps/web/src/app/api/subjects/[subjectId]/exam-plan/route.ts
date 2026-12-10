import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/server/auth/middleware";
import { getOwnedSubject } from "@/server/http/access";
import { withRoute } from "@/server/http/safe";
import { validTimeZone } from "@/server/http/timezone";
import { examPlan } from "@/server/progress/examPlan";

/** Los temas que conviene repasar hoy de cara al examen. */
export const GET = withRoute(async (request: NextRequest, { params }: { params: Promise<{ subjectId: string }> }) => {
  const userId = requireAuth(request);
  const subject = await getOwnedSubject((await params).subjectId, userId);
  if (!subject) return NextResponse.json({ error: "Materia no encontrada" }, { status: 404 });
  const timeZone = validTimeZone(request.nextUrl.searchParams.get("tz"));
  return NextResponse.json(await examPlan(userId, subject.id, timeZone));
});

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/server/auth/middleware";
import { withRoute } from "@/server/http/safe";
import { studiedDays, weakestTopic } from "@/server/progress/dashboard";

/** La zona que manda el cliente (ej. "America/Bogota"); si no es válida, UTC. */
function validTimeZone(value: string | null): string {
  if (!value || !/^[A-Za-z0-9_+\-/]{1,64}$/.test(value)) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return value;
  } catch {
    return "UTC";
  }
}

/** Lo que el inicio muestra además de las materias: días estudiados (calendario y racha) y el tema a reforzar. */
export const GET = withRoute(async (request: NextRequest) => {
  const userId = requireAuth(request);
  const timeZone = validTimeZone(request.nextUrl.searchParams.get("tz"));
  const [days, weakTopic] = await Promise.all([studiedDays(userId, timeZone), weakestTopic(userId)]);
  return NextResponse.json({ studiedDays: days, weakTopic });
});

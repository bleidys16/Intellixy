import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/server/auth/middleware";
import { withRoute } from "@/server/http/safe";
import { validTimeZone } from "@/server/http/timezone";
import { studiedDays, weakestTopic } from "@/server/progress/dashboard";

/** Lo que el inicio muestra además de las materias: días estudiados (calendario y racha) y el tema a reforzar. */
export const GET = withRoute(async (request: NextRequest) => {
  const userId = requireAuth(request);
  const timeZone = validTimeZone(request.nextUrl.searchParams.get("tz"));
  const [days, weakTopic] = await Promise.all([studiedDays(userId, timeZone), weakestTopic(userId)]);
  return NextResponse.json({ studiedDays: days, weakTopic });
});

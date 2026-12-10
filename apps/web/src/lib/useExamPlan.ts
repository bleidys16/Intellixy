import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { ExamPlan } from "@/lib/types";

/** El plan de hoy de una materia. `subjectId` null = no hay examen cerca, no se pide nada. */
export function useExamPlan(subjectId: string | null) {
  const [loaded, setLoaded] = useState<{ subjectId: string; plan: ExamPlan } | null>(null);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => {
    setFailed(false);
    setReloadKey((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!subjectId) return;
    let cancelled = false;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    apiFetch<ExamPlan>(`/subjects/${subjectId}/exam-plan?tz=${encodeURIComponent(timeZone)}`)
      .then((plan) => !cancelled && setLoaded({ subjectId, plan }))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [subjectId, reloadKey]);

  return { plan: loaded && loaded.subjectId === subjectId ? loaded.plan : null, failed, reload };
}

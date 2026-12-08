"use client";

import { useState } from "react";
import { ErrorNotice } from "@/components/ErrorNotice";
import { Modal } from "@/components/Modal";
import { apiFetch, errorMessage } from "@/lib/api";
import type { Subject } from "@/lib/types";

/** Anotar la fecha de un examen eligiendo la materia. */
export function ExamDateModal({
  subjects,
  today,
  onClose,
  onSaved,
}: {
  subjects: Subject[];
  today: string;
  onClose: () => void;
  onSaved: (subject: Subject) => void;
}) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId || !date) return;
    setSaving(true);
    setError(null);
    try {
      const { subject } = await apiFetch<{ subject: Subject }>(`/subjects/${subjectId}`, {
        method: "PATCH",
        body: JSON.stringify({ examDate: date }),
      });
      onSaved(subject);
      onClose();
    } catch (err) {
      setError(errorMessage(err, "No se pudo guardar la fecha"));
      setSaving(false);
    }
  }

  const field = "mt-1 w-full rounded-lg border border-ciruela/15 bg-white px-3 py-2 outline-none focus:border-turquesa";

  return (
    <Modal title="Fecha de examen" onClose={onClose}>
      <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
        <label className="text-sm font-medium">
          Materia
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={field}>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Fecha
          <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} autoFocus className={field} />
        </label>
        {error && <ErrorNotice message={error} />}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-sm font-medium hover:bg-ciruela/5">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || !date}
            className="rounded-full bg-ciruela px-4 py-2 text-sm font-medium text-oat disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { ExamDateModal } from "@/components/ExamDateModal";
import { daysBetween, examDay, longDay } from "@/lib/dates";
import type { Dashboard, Subject } from "@/lib/types";
import { useExamPlan } from "@/lib/useExamPlan";

const PAPER = { lima: "bg-note-lime", turquesa: "bg-card-turquoise", rosa: "bg-card-rose" };
const TAPE = { turquesa: "bg-turquesa/75", morado: "bg-folder-purple/80" };

/** Nota adhesiva con su tira de cinta; se endereza al pasar el cursor. */
function PostIt({
  paper,
  tape,
  tilt,
  children,
}: {
  paper: keyof typeof PAPER;
  tape: keyof typeof TAPE;
  tilt: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative rounded-[4px_4px_22px_4px] px-5 pb-4 pt-5 transition-transform duration-300 focus-within:rotate-0 hover:rotate-0 ${PAPER[paper]} ${tilt}`}
    >
      <span aria-hidden className={`absolute -top-2.5 left-1/2 h-[22px] w-[84px] -translate-x-1/2 -rotate-3 ${TAPE[tape]}`} />
      {children}
    </div>
  );
}

const LABEL = "text-xs font-bold uppercase tracking-wide text-ciruela/60";

/** El examen más cercano; si no hay ninguno anotado, invita a ponerlo. */
export function ExamNote({
  subjects,
  today,
  onUpdated,
}: {
  subjects: Subject[];
  today: string;
  onUpdated: (subject: Subject) => void;
}) {
  const [adding, setAdding] = useState(false);
  const upcoming = subjects
    .flatMap((s) => (s.examDate && examDay(s.examDate) >= today ? [{ subject: s, day: examDay(s.examDate) }] : []))
    .sort((a, b) => a.day.localeCompare(b.day));
  const [next, after] = upcoming;
  const { plan } = useExamPlan(next?.subject.id ?? null);
  const pending = plan?.topics.filter((t) => !t.doneToday) ?? [];

  if (!next) {
    return (
      <>
        <PostIt paper="lima" tape="morado" tilt="-rotate-1">
          <p className="font-display text-lg font-semibold">¿Tienes un examen cerca?</p>
          <p className="mt-1 text-sm text-ciruela/70">Anota la fecha y la verás en tu calendario.</p>
          <button type="button" onClick={() => setAdding(true)} className="mt-2 min-h-9 text-sm font-semibold underline underline-offset-4">
            Poner fecha
          </button>
        </PostIt>
        {adding && <ExamDateModal subjects={subjects} today={today} onClose={() => setAdding(false)} onSaved={onUpdated} />}
      </>
    );
  }

  const left = daysBetween(today, next.day);
  const mastery = next.subject.summary?.mastery ?? null;

  return (
    <PostIt paper="lima" tape="turquesa" tilt="-rotate-1">
      <Link href={`/subjects/${next.subject.id}`} className="block">
        <p className={LABEL}>Próximo examen</p>
        <p className="mt-1 font-display text-4xl font-semibold">{left === 0 ? "Hoy" : left === 1 ? "Mañana" : `${left} días`}</p>
        <p className="mt-1 font-semibold">{next.subject.name}</p>
        <p className="text-sm text-ciruela/70">
          {longDay(next.day)}
          {mastery !== null && ` · vas en ${Math.round(mastery * 100)}% de dominio`}
        </p>
      </Link>
      {plan && plan.topics.length > 0 && (
        <Link href={`/subjects/${next.subject.id}`} className="mt-2 block border-t border-ciruela/15 pt-2 text-sm">
          {left <= 1 && plan.questionCount > 0 ? (
            <span className="font-semibold underline underline-offset-4">Haz un simulacro con reloj</span>
          ) : pending.length === 0 ? (
            <span className="font-semibold">✓ Ya hiciste el repaso de hoy</span>
          ) : (
            <>
              <span className="font-semibold">Hoy repasa:</span> {pending.map((t) => t.name).join(" y ")}
            </>
          )}
        </Link>
      )}
      {after && (
        <p className="mt-2 border-t border-ciruela/15 pt-2 text-sm text-ciruela/70">
          Después: {after.subject.name}, en {daysBetween(today, after.day)} días
        </p>
      )}
    </PostIt>
  );
}

/** El tema más flojo, solo cuando hay uno claramente débil. */
export function WeakTopicNote({ topic }: { topic: NonNullable<Dashboard["weakTopic"]> }) {
  return (
    <PostIt paper="turquesa" tape="morado" tilt="rotate-1">
      <Link href={`/subjects/${topic.subjectId}`} className="block">
        <p className={LABEL}>Para reforzar</p>
        <p className="mt-1 font-display text-lg font-semibold">{topic.topicName}</p>
        <p className="text-sm text-ciruela/70">
          {topic.subjectName} · {Math.round(topic.mastery * 100)}% de dominio
        </p>
      </Link>
    </PostIt>
  );
}

/** Apunte libre del estudiante. Vive en este dispositivo (no se sincroniza). */
export function MyNote({ userId }: { userId: string }) {
  const key = `intellixy:nota:${userId}`;
  // Se monta solo en el cliente, así que puede leer al iniciar.
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  });

  function save(value: string) {
    setText(value);
    try {
      localStorage.setItem(key, value);
    } catch {
      // Sin almacenamiento la nota dura mientras la página esté abierta.
    }
  }

  return (
    <PostIt paper="rosa" tape="turquesa" tilt="-rotate-[0.6deg]">
      <label className="block">
        <span className={LABEL}>Mi nota</span>
        <textarea
          value={text}
          onChange={(e) => save(e.target.value)}
          rows={3}
          maxLength={280}
          placeholder="Escribe algo que no quieras olvidar…"
          className="mt-1 w-full resize-none bg-transparent text-[0.95rem] leading-6 outline-none placeholder:text-ciruela/40"
        />
      </label>
      <p className="text-xs text-ciruela/45">Solo se guarda en este dispositivo.</p>
    </PostIt>
  );
}

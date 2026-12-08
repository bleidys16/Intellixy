"use client";

import { useState } from "react";
import { Sparkle } from "@/components/Sparkle";
import { dayKey, monthName, parseDay, streak, weekdayName } from "@/lib/dates";

export interface CalendarExam {
  day: string;
  name: string;
  /** Clase de fondo con el color de la materia. */
  colorClass: string;
}

interface Props {
  today: string;
  studied: ReadonlySet<string>;
  exams: CalendarExam[];
}

type View = "mes" | "dia";
const VIEW_KEY = "intellixy:calendar-view";
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

/** La vista elegida se recuerda en el dispositivo. Se monta solo en el cliente, así que puede leerse al iniciar. */
function storedView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "dia" ? "dia" : "mes";
  } catch {
    return "mes";
  }
}

/**
 * El giro es una animación de cada cara y no una transformación 3D permanente: al terminar no queda
 * ningún `transform`, así el texto se ve nítido (las capas 3D en reposo salen borrosas).
 */
function face(visible: boolean, turns: number): string {
  const cell = "[grid-area:1/1]";
  // Antes del primer toque no hay nada que animar.
  if (turns === 0) return visible ? cell : `${cell} invisible`;
  return visible ? `${cell} motion-safe:animate-flip-in` : `${cell} invisible motion-safe:animate-flip-out`;
}

/**
 * Calendario del inicio con dos caras que se voltean: el mes (exámenes y días estudiados) y la hoja
 * del día, como un calendario de taco. Las dos ocupan la misma celda para que nada salte al girar.
 */
export function StudyCalendar({ today, studied, exams }: Props) {
  const [view, setView] = useState<View>(storedView);
  // Cuántas veces se ha tocado la cinta: reinicia la animación de despegarse en cada toque.
  const [turns, setTurns] = useState(0);
  const showDay = view === "dia";
  const days = streak(studied, today);

  function toggle() {
    const next: View = showDay ? "mes" : "dia";
    setView(next);
    setTurns((n) => n + 1);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Sin almacenamiento (modo privado) la vista simplemente no se recuerda.
    }
  }

  return (
    <section aria-label="Calendario" className="relative">
      <TapeToggle turns={turns} showDay={showDay} onClick={toggle} />
      <div className="grid">
        <div className={face(!showDay, turns)} inert={showDay}>
          <MonthFace today={today} studied={studied} exams={exams} />
        </div>
        <div className={face(showDay, turns)} inert={!showDay}>
          <DayFace today={today} exams={exams} active={showDay} />
        </div>
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-sm text-ciruela/70">
        <Sparkle className="h-3.5 w-3.5 shrink-0 text-teal-deep" />
        {days === 0
          ? "Estudia hoy y empieza tu racha"
          : `Racha de ${days} ${days === 1 ? "día" : "días"}${studied.has(today) ? "" : " · falta hoy"}`}
      </p>
    </section>
  );
}

/** Bordes rasgados de la cinta. */
const TORN = "[clip-path:polygon(0_0,100%_0,95%_25%,100%_50%,95%_75%,100%_100%,0_100%,5%_75%,0_50%,5%_25%)]";

/**
 * La cinta adhesiva del borde de arriba es el control para girar el calendario: dice a dónde lleva y
 * se despega un poco al tocarla. Va fuera de las dos caras para quedarse quieta mientras giran.
 */
function TapeToggle({ turns, showDay, onClick }: { turns: number; showDay: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={showDay ? "Ver el mes" : "Ver la hoja de hoy"}
      className="group absolute -top-5 left-1/2 z-10 flex h-11 w-28 -translate-x-1/2 items-center justify-center"
    >
      <span
        key={turns}
        className={`relative flex h-7 w-24 -rotate-3 items-center justify-center gap-1.5 text-sm font-semibold transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:-rotate-6 ${
          turns > 0 ? "motion-safe:animate-tape-peel" : ""
        }`}
      >
        <span aria-hidden className={`absolute inset-0 bg-folder-purple/90 ${TORN}`} />
        <span className="relative">{showDay ? "Mes" : "Hoy"}</span>
        <svg viewBox="0 0 24 24" aria-hidden className="relative h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />
        </svg>
      </span>
    </button>
  );
}

function MonthFace({ today, studied, exams }: Props) {
  // Meses de distancia respecto al actual.
  const [offset, setOffset] = useState(0);
  const base = parseDay(today);
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  const lead = (first.getDay() + 6) % 7; // La semana empieza en lunes.
  const length = new Date(year, month + 1, 0).getDate();
  // Siempre seis semanas, para que la altura no cambie al pasar de mes.
  const cells = Array.from({ length: 42 }, (_, i) => {
    const n = i - lead + 1;
    return n >= 1 && n <= length ? dayKey(new Date(year, month, n)) : null;
  });
  const arrow = "flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none text-ciruela/60 hover:bg-ciruela/5 hover:text-ciruela";

  return (
    <div className="h-full rounded-3xl border border-ciruela/10 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="pl-1 font-display text-lg font-semibold">
          {monthName(dayKey(first))} <span className="font-normal text-ciruela/50">{year}</span>
        </p>
        <div className="flex">
          <button type="button" onClick={() => setOffset((v) => v - 1)} aria-label="Mes anterior" className={arrow}>
            ‹
          </button>
          <button type="button" onClick={() => setOffset((v) => v + 1)} aria-label="Mes siguiente" className={arrow}>
            ›
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 text-center text-xs font-semibold text-ciruela/40" aria-hidden>
        {WEEKDAYS.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-y-0.5">
        {cells.map((key, i) => {
          if (!key) return <li key={i} aria-hidden className="h-9 2xl:h-11" />;
          const exam = exams.find((e) => e.day === key);
          const isToday = key === today;
          const didStudy = studied.has(key);
          const note = [isToday && "hoy", exam && `examen de ${exam.name}`, didStudy && "estudiaste"].filter(Boolean).join(", ");
          const tone = isToday
            ? `bg-ciruela font-semibold text-oat ${exam ? "ring-2 ring-wine ring-offset-1" : ""}`
            : exam
              ? `${exam.colorClass} font-semibold`
              : "";
          return (
            <li key={key} className="flex h-9 items-center justify-center 2xl:h-11" title={note || undefined}>
              <span className={`relative flex h-9 w-9 max-w-full items-center justify-center rounded-full text-sm 2xl:h-11 2xl:w-11 2xl:text-base ${tone}`}>
                {parseDay(key).getDate()}
                {didStudy && (
                  <Sparkle className={`absolute bottom-0.5 h-2 w-2 ${isToday ? "text-turquesa" : "text-teal-deep"}`} />
                )}
                {note && <span className="sr-only">, {note}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function DayFace({ today, exams, active }: { today: string; exams: CalendarExam[]; active: boolean }) {
  const date = parseDay(today);
  const todays = exams.filter((e) => e.day === today);

  return (
    <div className="relative flex h-full flex-col rounded-[18px] border-[1.5px] border-ciruela bg-white shadow-[6px_6px_0_var(--color-folder-purple)]">
      <span aria-hidden className="absolute -top-2.5 left-[26%] h-6 w-2.5 rounded-full bg-ciruela" />
      <span aria-hidden className="absolute -top-2.5 right-[26%] h-6 w-2.5 rounded-full bg-ciruela" />
      <p className="rounded-t-[16px] border-b-[1.5px] border-ciruela bg-card-rose pb-3 pt-5 text-center font-display text-lg font-semibold">
        {monthName(today)} {date.getFullYear()}
      </p>
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-3">
        {/* La clase se pone al mostrar esta cara, así la animación vuelve a correr en cada giro. */}
        <p className={`font-display text-[7.5rem] font-semibold leading-none ${active ? "motion-safe:animate-day-drop" : ""}`}>
          {date.getDate()}
        </p>
        <p className="mt-1 font-display text-2xl text-ciruela/70">{weekdayName(today)}</p>
        {todays.length > 0 && (
          <p className="mt-3 text-center text-sm font-semibold text-wine">Hoy: examen de {todays.map((e) => e.name).join(", ")}</p>
        )}
      </div>
      <span aria-hidden className="mx-4 mb-3 border-t-2 border-dashed border-ciruela/15" />
    </div>
  );
}

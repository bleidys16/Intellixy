"use client";

import { useRef, useState } from "react";
import { FolderShape } from "@/components/FolderShape";
import { Sparkle } from "@/components/Sparkle";
import { SubjectColorPicker } from "@/components/SubjectColorPicker";
import { apiFetch, errorMessage } from "@/lib/api";
import { addDays, dayKey, daysBetween, longDay, parseDay } from "@/lib/dates";
import { DEFAULT_SUBJECT_COLOR, subjectFolderClasses } from "@/lib/subjectColors";
import { MATERIAL_ACCEPT, uploadMaterial } from "@/lib/uploadMaterial";
import type { Subject } from "@/lib/types";

/** Las pantallas de la bienvenida (`/bienvenida`). Cada una ocupa todo el alto: contenido arriba, botones abajo. */

const TITLE = "animate-pop-up font-display text-3xl font-semibold";
const BUTTON =
  "w-full animate-pop-up rounded-full bg-ciruela py-3 font-medium text-oat transition-opacity hover:opacity-90 disabled:opacity-60";
const LINK = "py-2 text-sm text-ciruela/60 hover:text-ciruela";
const delay = (seconds: number) => ({ animationDelay: `${seconds}s` });

function Folder({ name, color, detail, peek }: { name: string; color: string | null; detail: string; peek?: React.ReactNode }) {
  const folder = subjectFolderClasses(color);
  return (
    <div className="mx-auto flex w-56 flex-col">
      <FolderShape backClass={folder.back} slopeClass={folder.slope} frontClass={folder.card} peek={peek}>
        <p className="mt-auto truncate font-display text-lg font-semibold">{name || "Tu materia"}</p>
        <p className="text-sm text-ciruela/60">{detail}</p>
      </FolderShape>
    </div>
  );
}

export function HelloStep({ name, onNext }: { name: string; onNext: () => void }) {
  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="animate-star-drop">
          <div className="flex h-32 w-32 animate-float items-center justify-center rounded-full bg-ciruela">
            <Sparkle className="h-20 w-20 text-turquesa" />
          </div>
        </div>
        <h1 style={delay(0.7)} className={`mt-8 ${TITLE}`}>
          Hola, {name}
        </h1>
        <p style={delay(0.85)} className="mt-2 max-w-64 animate-pop-up text-ciruela/60">
          Vamos a armar tu escritorio de estudio. Son tres pasitos.
        </p>
      </div>
      <button type="button" onClick={onNext} style={delay(1.05)} className={BUTTON}>
        Empezar
      </button>
    </>
  );
}

export function SubjectStep({ onCreated }: { onCreated: (subject: Subject) => void }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(DEFAULT_SUBJECT_COLOR.hex);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Escribe el nombre de tu materia");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { subject } = await apiFetch<{ subject: Subject }>("/subjects", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), color }),
      });
      onCreated(subject);
    } catch (err) {
      setError(errorMessage(err, "No se pudo crear la materia. Inténtalo de nuevo."));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col pt-6">
        <h1 className={TITLE}>¿Qué estás estudiando?</h1>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          maxLength={60}
          placeholder="ej. Biología celular"
          aria-label="Nombre de la materia"
          style={delay(0.08)}
          className="mt-5 w-full animate-pop-up rounded-xl border border-ciruela/15 bg-white px-4 py-3 outline-none focus:border-turquesa"
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-wine">
            {error}
          </p>
        )}
        <div style={delay(0.16)} className="mt-3 flex animate-pop-up justify-center">
          <SubjectColorPicker value={color} onChange={setColor} />
        </div>
        <div style={delay(0.3)} className="my-auto animate-pop-up py-6">
          {/* La `key` hace que la carpeta se sacuda cada vez que cambia de color. */}
          <div key={color} className="animate-wiggle">
            <Folder name={name} color={color} detail="Sin apuntes todavía" />
          </div>
        </div>
      </div>
      <button type="submit" disabled={busy} className={BUTTON}>
        {busy ? "Creando tu carpeta..." : "Crear mi carpeta"}
      </button>
    </form>
  );
}

const PAPER_TILTS = [-18, 12, -6];

export function NotesStep({ subject, onNext }: { subject: Subject; onNext: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploaded, setUploaded] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(files: File[]) {
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    for (const file of files) {
      try {
        await uploadMaterial(subject.id, file);
        setUploaded((n) => n + 1);
      } catch (err) {
        setError(`${file.name}: ${errorMessage(err, "no se pudo subir")}`);
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  const papers =
    (busy || uploaded > 0) &&
    PAPER_TILTS.map((tilt, i) => (
      <span
        key={tilt}
        aria-hidden
        style={{ left: `${3 + i * 1.75}rem`, "--tilt": `${tilt}deg`, ...delay(i * 0.3) } as React.CSSProperties}
        className="absolute -top-10 flex h-24 w-20 animate-paper-in flex-col gap-2 rounded-md border border-ciruela/10 bg-white p-3 motion-reduce:hidden"
      >
        {[0, 1, 2, 3].map((line) => (
          <span key={line} className="h-1 rounded-full bg-ciruela/10" />
        ))}
      </span>
    ));

  const detail = uploaded > 0 ? `${uploaded} ${uploaded === 1 ? "archivo" : "archivos"}` : busy ? "Guardando..." : "Sin apuntes todavía";

  return (
    <>
      <div className="flex flex-1 flex-col pt-6">
        <h1 className={TITLE}>Mete tus apuntes</h1>
        <p style={delay(0.08)} className="mt-2 animate-pop-up text-ciruela/60">
          Un PDF o fotos de tu cuaderno.
        </p>
        <div style={delay(0.2)} className="mt-auto animate-pop-up pt-14">
          <div className={uploaded > 0 && !busy ? "animate-wiggle" : ""}>
            <Folder name={subject.name} color={subject.color} detail={detail} peek={papers} />
          </div>
        </div>
        <div className="mb-auto min-h-24 pt-5 text-center" aria-live="polite">
          {uploaded > 0 && !busy && (
            <>
              <p className="animate-pop-up text-sm text-ciruela/60">Con ellos vas a poder usar:</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm font-medium">
                {[
                  ["Tarjetas", "bg-card-purple"],
                  ["Preguntas", "bg-card-turquoise"],
                  ["Tutor", "bg-card-yellow"],
                ].map(([label, background], i) => (
                  <span key={label} style={delay(0.15 + i * 0.18)} className={`animate-pop-up rounded-full px-3.5 py-1.5 ${background}`}>
                    {label}
                  </span>
                ))}
              </div>
            </>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-wine">
              {error}
            </p>
          )}
        </div>
      </div>

      <input
        ref={input}
        type="file"
        multiple
        accept={MATERIAL_ACCEPT}
        onChange={(e) => void handleFiles(Array.from(e.target.files ?? []))}
        className="hidden"
      />
      {uploaded > 0 && !busy ? (
        <button type="button" onClick={onNext} className={BUTTON}>
          Continuar
        </button>
      ) : (
        <>
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className={BUTTON}>
            {busy ? "Subiendo tus apuntes..." : "Subir apuntes"}
          </button>
          <button type="button" disabled={busy} onClick={onNext} className={`${LINK} ${busy ? "invisible" : ""}`}>
            Lo hago después
          </button>
        </>
      )}
    </>
  );
}

export function ExamStep({ subject, onNext }: { subject: Subject; onNext: (saved: boolean) => void }) {
  const [today] = useState(() => dayKey(new Date()));
  const [day, setDay] = useState("");
  const [otherDate, setOtherDate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextDays = Array.from({ length: 14 }, (_, i) => addDays(today, i + 1));
  const left = day ? daysBetween(today, day) : 0;

  function choose(value: string) {
    setDay(value);
    setError(null);
  }

  async function save() {
    if (left < 1) {
      setError("Elige el día de tu examen, o toca “Aún no sé”.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/subjects/${subject.id}`, { method: "PATCH", body: JSON.stringify({ examDate: day }) });
      onNext(true);
    } catch (err) {
      setError(errorMessage(err, "No se pudo guardar la fecha. Inténtalo de nuevo."));
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-1 flex-col pt-6">
        <h1 className={TITLE}>¿Cuándo es tu examen?</h1>
        <p style={delay(0.08)} className="mt-2 animate-pop-up text-ciruela/60">
          Toca el día y te armo un plan de repaso.
        </p>

        <div className="mt-8 grid grid-cols-7 gap-y-2">
          {nextDays.map((value, i) => (
            <button
              key={value}
              type="button"
              onClick={() => choose(value)}
              aria-label={longDay(value)}
              aria-pressed={day === value}
              style={delay(0.15 + i * 0.03)}
              className="relative flex h-14 animate-pop-up flex-col items-center justify-center rounded-xl font-semibold hover:bg-ciruela/5"
            >
              <span className="text-xs font-normal text-ciruela/60">{"DLMMJVS"[parseDay(value).getDay()]}</span>
              {parseDay(value).getDate()}
              {day === value && (
                <svg
                  aria-hidden
                  viewBox="0 0 44 52"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="pointer-events-none absolute inset-y-0 left-1/2 h-full w-11 -translate-x-1/2 text-wine"
                >
                  <path
                    pathLength={1}
                    strokeDasharray={1}
                    className="animate-ring-draw"
                    d="M30 5C12-1 2 14 3 29s11 22 22 20 18-13 16-27S28 3 17 7"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>

        {otherDate ? (
          <label className="mt-3 block animate-pop-up text-sm font-medium">
            Fecha del examen
            <input
              type="date"
              min={addDays(today, 1)}
              value={day}
              onChange={(e) => choose(e.target.value)}
              className="mt-1 w-full rounded-xl border border-ciruela/15 bg-white px-4 py-2.5 outline-none focus:border-turquesa"
            />
          </label>
        ) : (
          <button type="button" onClick={() => setOtherDate(true)} className={`mt-2 self-center ${LINK}`}>
            Es otro día
          </button>
        )}

        <div className="my-auto min-h-24 py-3 text-center" aria-live="polite">
          {left > 0 && (
            <div key={day} className="animate-pop-up">
              <p className="font-display text-5xl font-semibold">{left}</p>
              <p className="text-ciruela/60">{left === 1 ? "día para tu examen" : "días para tu examen"}</p>
            </div>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm text-wine">
              {error}
            </p>
          )}
        </div>
      </div>

      <button type="button" disabled={busy} onClick={() => void save()} className={BUTTON}>
        {busy ? "Guardando..." : "Terminar"}
      </button>
      <button type="button" disabled={busy} onClick={() => onNext(false)} className={LINK}>
        Aún no sé
      </button>
    </>
  );
}

/** Estrellitas que salen en círculo desde la carpeta al terminar. */
const BURST = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * 2 * Math.PI;
  const distance = 6 + (i % 3) * 1.75;
  return {
    x: `${(Math.cos(angle) * distance).toFixed(2)}rem`,
    y: `${(Math.sin(angle) * distance).toFixed(2)}rem`,
    size: ["h-3 w-3", "h-4 w-4", "h-5 w-5", "h-6 w-6"][i % 4],
    color: ["text-turquesa", "text-pastel-purple", "text-soft-blue", "text-ciruela"][i % 4],
    delay: 0.35 + (i % 3) * 0.08,
  };
});

export function DoneStep({
  name,
  subject,
  hasExam,
  onFinish,
}: {
  name: string;
  subject: Subject;
  hasExam: boolean;
  onFinish: () => void;
}) {
  return (
    <>
      <div className="relative flex flex-1 flex-col justify-center text-center">
        {BURST.map((star, i) => (
          <span
            key={i}
            aria-hidden
            style={{ "--x": star.x, "--y": star.y, ...delay(star.delay) } as React.CSSProperties}
            className="pointer-events-none absolute left-1/2 top-[38%] animate-burst motion-reduce:hidden"
          >
            <Sparkle className={`${star.size} ${star.color}`} />
          </span>
        ))}
        <div className="animate-pop-up text-left">
          <Folder name={subject.name} color={subject.color} detail="Lista para estudiar" />
        </div>
        <h1 style={delay(0.25)} className={`mt-8 ${TITLE}`}>
          Todo listo, {name}
        </h1>
        <p style={delay(0.4)} className="mt-2 animate-pop-up text-ciruela/60">
          {hasExam ? "Tu examen ya está marcado en el calendario." : "Tu primera carpeta ya está en tu escritorio."}
        </p>
      </div>
      <button type="button" onClick={onFinish} style={delay(0.6)} className={BUTTON}>
        Ir a mi escritorio
      </button>
    </>
  );
}

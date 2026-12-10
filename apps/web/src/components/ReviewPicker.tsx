"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/Modal";
import { subjectFolderClasses } from "@/lib/subjectColors";
import type { Subject } from "@/lib/types";

const ALL = "todas";

const cards = (n: number) => `${n} ${n === 1 ? "tarjeta" : "tarjetas"}`;

/** Elegir qué repasar hoy: todas las materias mezcladas (lo marcado de entrada) o una sola. */
export function ReviewPicker({ subjects, onClose }: { subjects: Subject[]; onClose: () => void }) {
  const router = useRouter();
  const [selected, setSelected] = useState(ALL);
  const [starting, setStarting] = useState(false);

  // Primero las que tienen más pendientes; las que están al día quedan al final, sin poder elegirse.
  const sorted = [...subjects].sort((a, b) => (b.summary?.dueCards ?? 0) - (a.summary?.dueCards ?? 0));
  const total = sorted.reduce((sum, s) => sum + (s.summary?.dueCards ?? 0), 0);
  const count = selected === ALL ? total : (sorted.find((s) => s.id === selected)?.summary?.dueCards ?? 0);

  function start() {
    setStarting(true);
    router.push(selected === ALL ? "/repaso" : `/subjects/${selected}/flashcards`);
  }

  return (
    <Modal title="¿Qué quieres repasar?" onClose={onClose}>
      <p className="-mt-2 text-sm text-ciruela/60">Tienes {cards(total)} para hoy.</p>
      <div className="-mx-1 mt-3 grid max-h-[45vh] grid-cols-2 gap-3 overflow-y-auto p-1">
        <FolderOption
          name="Todas mezcladas"
          detail={cards(total)}
          tabClass="bg-ciruela"
          frontClass="bg-ciruela/5"
          selected={selected === ALL}
          onSelect={() => setSelected(ALL)}
        />
        {sorted.map((s) => {
          const due = s.summary?.dueCards ?? 0;
          const folder = subjectFolderClasses(s.color);
          return (
            <FolderOption
              key={s.id}
              name={s.name}
              detail={due > 0 ? cards(due) : "Al día"}
              tabClass={folder.back}
              frontClass={folder.card}
              selected={selected === s.id}
              disabled={due === 0}
              onSelect={() => setSelected(s.id)}
            />
          );
        })}
      </div>
      <button
        type="button"
        onClick={start}
        disabled={starting}
        className="mt-4 min-h-11 w-full rounded-full bg-ciruela px-5 text-sm font-semibold text-oat disabled:opacity-50"
      >
        {starting ? "Abriendo..." : `Empezar · ${cards(count)}`}
      </button>
    </Modal>
  );
}

function FolderOption({
  name,
  detail,
  tabClass,
  frontClass,
  selected,
  disabled = false,
  onSelect,
}: {
  name: string;
  detail: string;
  tabClass: string;
  frontClass: string;
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      className="flex flex-col rounded-xl text-left disabled:cursor-default disabled:opacity-50"
    >
      <span aria-hidden className={`-mb-0.5 h-2.5 w-2/5 rounded-t-lg ${tabClass}`} />
      <span
        className={`relative flex min-h-16 flex-1 flex-col rounded-xl rounded-tl-none border-2 p-3 ${frontClass} ${
          selected ? "border-ciruela" : "border-transparent"
        }`}
      >
        <span className="break-words pr-6 text-sm font-semibold leading-snug">{name}</span>
        <span className="mt-0.5 text-xs text-ciruela/60">{detail}</span>
        {selected && (
          <span aria-hidden className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-ciruela text-oat">
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
        )}
      </span>
    </button>
  );
}

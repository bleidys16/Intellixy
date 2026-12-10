"use client";

import { useState } from "react";
import { Modal } from "@/components/Modal";
import { Sparkle } from "@/components/Sparkle";
import { TutorChat } from "@/components/TutorChat";
import type { QuizItem } from "@/lib/types";

/** Igual que el tope de la API para un mensaje al tutor. */
const MAX_MESSAGE = 1000;

/** La pregunta que se le manda al tutor: qué falló, cuál era la correcta y la cita de los apuntes. */
function explainMessage(item: QuizItem): string {
  const result = item.result!;
  const { prompt, options } = item.question;
  return [
    `Explícame por qué fallé esta pregunta: ${prompt}`,
    result.givenAnswer ? `Yo respondí: ${options[result.givenAnswer]}` : null,
    `La respuesta correcta es: ${options[result.correctOption]}`,
    `Mis apuntes dicen: «${result.source.quote}»`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_MESSAGE);
}

/**
 * "Explícamelo": abre el tutor encima del quiz, ya con la pregunta fallada, sin perder dónde se iba.
 * Al volver a abrirlo se retoma la misma conversación para no gastar otra pregunta del día.
 */
export function ExplainButton({ subjectId, item }: { subjectId: string; item: QuizItem }) {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-ciruela bg-white px-5 text-sm font-semibold text-ciruela transition-transform hover:-translate-y-0.5"
      >
        <Sparkle className="h-3.5 w-3.5 text-teal-deep" />
        Explícamelo
      </button>
      {open && (
        <Modal title="Tu tutor" size="wide" onClose={() => setOpen(false)}>
          <TutorChat
            subjectId={subjectId}
            initialQuestion={explainMessage(item)}
            initialConversationId={conversationId}
            onConversationStarted={setConversationId}
          />
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={() => setOpen(false)} className="min-h-10 rounded-full px-4 text-sm font-medium hover:bg-ciruela/5">
              Cerrar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

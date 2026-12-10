"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FullPageStatus } from "@/components/FullPageStatus";
import { DoneStep, ExamStep, HelloStep, NotesStep, SubjectStep } from "@/components/OnboardingSteps";
import { Sparkle } from "@/components/Sparkle";
import { useSession } from "@/lib/useSession";
import type { Subject } from "@/lib/types";

type Step = "hola" | "materia" | "apuntes" | "examen" | "listo";
/** Los pasos que cuentan para las estrellitas de avance. */
const NUMBERED: Step[] = ["materia", "apuntes", "examen"];

/** Bienvenida guiada tras crear la cuenta: deja la primera materia creada, con apuntes y fecha de examen. */
export default function WelcomePage() {
  const { user, loading, error, retry } = useSession();
  const router = useRouter();
  const [step, setStep] = useState<Step>("hola");
  const [subject, setSubject] = useState<Subject | null>(null);
  const [hasExam, setHasExam] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [loading, user, router]);

  if (loading || !user) {
    return <FullPageStatus error={error} onRetry={retry} />;
  }

  const firstName = user.name.split(" ")[0];
  const current = NUMBERED.indexOf(step);
  const goHome = () => router.push("/");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col overflow-x-clip px-6 py-5 motion-reduce:**:animate-none sm:my-auto sm:max-h-[46rem] sm:min-h-[40rem]">
      <div className="flex h-8 items-center justify-between">
        {current >= 0 ? (
          <div role="img" aria-label={`Paso ${current + 1} de ${NUMBERED.length}`} className="flex items-center gap-1.5">
            {NUMBERED.map((s, i) => (
              <Sparkle
                key={s}
                className={`transition-all duration-300 ${i === current ? "h-5 w-5" : "h-3.5 w-3.5"} ${i <= current ? "text-ciruela" : "text-ciruela/20"}`}
              />
            ))}
          </div>
        ) : (
          <span />
        )}
        {step !== "listo" && (
          <button type="button" onClick={goHome} className="px-2 py-1 text-sm text-ciruela/60 hover:text-ciruela">
            Saltar
          </button>
        )}
      </div>

      {step === "hola" && <HelloStep name={firstName} onNext={() => setStep("materia")} />}
      {step === "materia" && (
        <SubjectStep
          onCreated={(created) => {
            setSubject(created);
            setStep("apuntes");
          }}
        />
      )}
      {step === "apuntes" && subject && <NotesStep subject={subject} onNext={() => setStep("examen")} />}
      {step === "examen" && subject && (
        <ExamStep
          subject={subject}
          onNext={(saved) => {
            setHasExam(saved);
            setStep("listo");
          }}
        />
      )}
      {step === "listo" && subject && <DoneStep name={firstName} subject={subject} hasExam={hasExam} onFinish={goHome} />}
    </main>
  );
}

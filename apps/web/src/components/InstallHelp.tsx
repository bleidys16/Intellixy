"use client";

import { Modal } from "@/components/Modal";
import { isAppleMobile } from "@/lib/install";

/** Cómo instalar a mano, para los navegadores que no tienen ventana de instalación (como el del iPhone). */
export function InstallHelp({ onClose }: { onClose: () => void }) {
  const steps = isAppleMobile()
    ? ["Abre Intellixy en Safari.", "Toca el botón Compartir (el cuadro con la flecha hacia arriba).", "Elige «Agregar a inicio»."]
    : ["Abre Intellixy en Chrome, en tu celular.", "Toca el menú ⋮ de arriba a la derecha.", "Elige «Instalar app» o «Agregar a pantalla principal»."];

  return (
    <Modal title="Instalar Intellixy" onClose={onClose}>
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-ciruela/60">Te quedará con su icono, como cualquier otra app.</p>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="min-h-10 rounded-full bg-ciruela px-5 text-sm font-semibold text-oat transition-opacity hover:opacity-90"
        >
          Entendido
        </button>
      </div>
    </Modal>
  );
}

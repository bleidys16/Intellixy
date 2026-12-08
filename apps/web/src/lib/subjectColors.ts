/**
 * Colores de materia de la paleta (ver "Identidad visual y paleta" del plan). El `hex` es lo que se guarda en
 * `subjects.color`; `card` es su tono suave al 35% sobre Oat Milk, con texto ciruela encima (11 a 14:1).
 * `back` y `slope` son un tono más marcado para la pestaña de la carpeta, que no lleva texto.
 */
export const SUBJECT_COLORS = [
  { hex: "#8CA7F4", name: "Azul", card: "bg-card-blue", back: "bg-folder-blue", slope: "text-folder-blue" },
  { hex: "#D98CF4", name: "Morado", card: "bg-card-purple", back: "bg-folder-purple", slope: "text-folder-purple" },
  { hex: "#DBF48C", name: "Lima", card: "bg-card-lime", back: "bg-folder-lime", slope: "text-folder-lime" },
  { hex: "#56DFCF", name: "Turquesa", card: "bg-card-turquoise", back: "bg-folder-turquoise", slope: "text-folder-turquoise" },
  { hex: "#F4D98C", name: "Amarillo", card: "bg-card-yellow", back: "bg-folder-yellow", slope: "text-folder-yellow" },
  { hex: "#F48C96", name: "Rosa", card: "bg-card-rose", back: "bg-folder-rose", slope: "text-folder-rose" },
] as const;

export const DEFAULT_SUBJECT_COLOR = SUBJECT_COLORS[0];

/** Clases de la carpeta para un color guardado; cae al azul si el color no es de la paleta. */
export function subjectFolderClasses(color: string | null) {
  return SUBJECT_COLORS.find((c) => c.hex.toLowerCase() === color?.toLowerCase()) ?? DEFAULT_SUBJECT_COLOR;
}

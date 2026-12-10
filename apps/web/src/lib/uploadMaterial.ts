import { upload } from "@vercel/blob/client";
import { apiFetch, getToken } from "./api";
import type { Material } from "./types";

export const MATERIAL_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp";

/** Sube un archivo a una materia y devuelve el material creado (todavía se está leyendo). */
export async function uploadMaterial(subjectId: string, file: File): Promise<Material> {
  // Paso 1: el navegador sube el archivo directo a Vercel Blob (las funciones serverless
  // cortan el cuerpo de la petición en 4.5MB, muy poco para un PDF o una foto de apuntes).
  const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")) : "";
  const token = getToken();
  const blob = await upload(`${subjectId}/${crypto.randomUUID()}${ext}`, file, {
    access: "private",
    handleUploadUrl: `/api/subjects/${subjectId}/materials/upload`,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  // Paso 2: ya en Blob, se valida de verdad (tipo por bytes, cuotas) y se crea el material.
  const { material } = await apiFetch<{ material: Material }>(`/subjects/${subjectId}/materials/finalize`, {
    method: "POST",
    body: JSON.stringify({ pathname: blob.pathname, name: file.name }),
  });
  return material;
}

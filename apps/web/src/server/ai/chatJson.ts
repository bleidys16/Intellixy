import { getGroqApiKey, groqChat, isRateLimit, retryDelayMs } from "./groq";

/** Saca el objeto JSON de la respuesta del modelo, que a veces lo envuelve en ``` o añade texto. */
export function extractJson(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "");

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error(`No se encontró un JSON en la respuesta del modelo:\n${raw}`);
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

/**
 * Tope de espera acumulada cuando Groq está al límite. El cupo de tokens es por minuto, así que con
 * esto basta para que se libere; y sumado a dos intentos de 45 s cabe en los 300 s (`maxDuration`)
 * de las rutas que llaman a la IA.
 */
const MAX_RATE_WAIT_MS = 90_000;
const MAX_RATE_ROUNDS = 4;

/**
 * Modelos de respaldo. En Groq cada modelo tiene su propio cupo por minuto, así que cuando el principal
 * (GROQ_MODEL) está al límite se pide al siguiente en vez de hacer esperar al estudiante.
 */
const DEFAULT_FALLBACK_MODELS = "openai/gpt-oss-120b,openai/gpt-oss-20b";

function textModels(): string[] {
  const primary = process.env.GROQ_MODEL ?? "qwen/qwen3.8-27b";
  const fallbacks = (process.env.GROQ_FALLBACK_MODELS ?? DEFAULT_FALLBACK_MODELS).split(",");
  return [...new Set([primary, ...fallbacks.map((m) => m.trim()).filter(Boolean)])];
}

/**
 * Pide al modelo una respuesta JSON y la valida. `validate` recibe el JSON ya parseado y devuelve
 * el resultado tipado, o lanza si no tiene la forma esperada. Se reintenta una vez más: con estos
 * modelos un JSON cortado o mal formado es lo más común y suele salir bien al segundo intento.
 *
 * El límite de Groq (429) no gasta esos dos intentos: se pasa al siguiente modelo y, solo si todos
 * están al límite, se espera lo que Groq indique. Si pide más de lo que se puede esperar (cupo diario
 * agotado), falla enseguida.
 */
export async function chatJson<T>(input: {
  system: string;
  /** Turnos anteriores de la conversación (opcional), en orden, entre el sistema y el mensaje nuevo. */
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  user: string;
  maxTokens: number;
  validate: (parsed: unknown) => T;
}): Promise<T> {
  getGroqApiKey();
  const messages = [
    { role: "system", content: input.system },
    ...(input.history ?? []),
    { role: "user", content: input.user },
  ];
  const models = textModels();

  let current = 0;
  let failures = 0;
  let rounds = 0;
  let waited = 0;
  let shortestWait = Infinity;
  while (true) {
    const model = models[current];
    try {
      const data = await groqChat({
        model,
        temperature: 0.2,
        max_tokens: input.maxTokens,
        // Los gpt-oss razonan antes de contestar: al mínimo para que no gasten tiempo ni cupo en eso.
        ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        messages,
      });
      const raw = data?.choices?.[0]?.message?.content ?? "";
      return input.validate(extractJson(raw));
    } catch (err) {
      if (isRateLimit(err)) {
        shortestWait = Math.min(shortestWait, retryDelayMs(err));
        if (current < models.length - 1) {
          current++;
          continue;
        }
        if (rounds >= MAX_RATE_ROUNDS || waited + shortestWait > MAX_RATE_WAIT_MS) throw err;
        rounds++;
        waited += shortestWait;
        console.warn(`[ia] todos los modelos al límite, reintento en ${Math.round(shortestWait / 1000)} s`);
        await new Promise((resolve) => setTimeout(resolve, shortestWait));
        current = 0;
        shortestWait = Infinity;
        continue;
      }
      if (++failures >= 2) throw err;
    }
  }
}

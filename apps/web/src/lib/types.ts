export interface User {
  id: string;
  name: string;
  email: string;
}

/** Lo que muestra la tarjeta de materia en el inicio. */
export interface SubjectSummary {
  materialCount: number;
  /** Dominio general de 0 a 1; null mientras no haya respuestas suficientes para medirlo. */
  mastery: number | null;
  status: TopicStatus;
  /** Tarjetas que ya toca repasar. */
  dueCards: number;
  /** Última vez que respondió o repasó algo; null si nunca. */
  lastStudiedAt: string | null;
}

export interface Subject {
  id: string;
  userId: string;
  name: string;
  color: string | null;
  examDate: string | null;
  position: number;
  createdAt: string;
  /** Solo viene en el listado; una materia recién creada aún no lo trae. */
  summary?: SubjectSummary;
}

export interface Question {
  id: string;
  subjectId: string;
  topicId: string;
  chunkId: string;
  prompt: string;
  options: { a: string; b: string; c: string; d: string };
  correctOption: "a" | "b" | "c" | "d";
  explanation: string;
  sourceQuote: string;
  createdAt: string;
  topic?: { id: string; name: string };
  /** Material de origen de la pregunta (para agruparlas por material). */
  material: { id: string; name: string; type: "text" | "pdf" | "image" };
}

export type MaterialStatus = "pendiente" | "procesando" | "listo" | "error";

export interface Material {
  id: string;
  subjectId: string;
  type: "text" | "pdf" | "image";
  name: string;
  status: MaterialStatus;
  mimeType: string | null;
  sizeBytes: number;
  pageCount: number | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MaterialChunk {
  id: string;
  page: number;
  text: string;
}

export type GenerationStatus = "pendiente" | "procesando" | "listo" | "error";

/** Trabajo de generación de preguntas: la API responde al instante y esto se consulta hasta que termine. */
export type GenerationKind = "preguntas" | "tarjetas";

export interface GenerationJob {
  id: string;
  subjectId: string;
  materialId: string;
  status: GenerationStatus;
  /** Qué se está generando. */
  kind: GenerationKind;
  count: number;
  /** Elementos guardados, preguntas o tarjetas según `kind` (cuando status = "listo"). */
  questionCount: number;
  /** Preguntas que el modelo devolvió pero no pasaron la verificación de cita. */
  discarded: number;
  /** true si el material era muy largo y solo se usó una parte. */
  sampled: boolean;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export type OptionLetter = "a" | "b" | "c" | "d";

export interface QuizAttempt {
  id: string;
  subjectId: string;
  status: "en_curso" | "terminado";
  total: number;
  /** Aciertos; null mientras el intento está en curso. */
  score: number | null;
  createdAt: string;
  finishedAt: string | null;
}

/** Fila del historial: el intento y cuántas preguntas lleva respondidas. */
export interface QuizSummary extends QuizAttempt {
  answered: number;
}

export interface QuizSource {
  quote: string;
  page: number;
  materialId: string;
  materialName: string;
}

/** Lo que la API revela solo después de responder. */
export interface QuizResult {
  givenAnswer: OptionLetter | null;
  isCorrect: boolean | null;
  correctOption: OptionLetter;
  explanation: string;
  source: QuizSource;
}

export interface QuizItem {
  position: number;
  question: {
    id: string;
    prompt: string;
    options: Record<OptionLetter, string>;
    topic: { id: string; name: string };
    material: { id: string; name: string; type: "text" | "pdf" | "image" };
  };
  answered: boolean;
  result: QuizResult | null;
}

export interface QuizAnswerResponse {
  result: QuizResult;
  attempt: QuizAttempt;
  remaining: number;
}

/** Resultado de un repaso de tarjeta (botones "lo sabía / dudé / no lo sabía"). */
export type ReviewResult = "sabia" | "dude" | "no_sabia";

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  /** Caja Leitner, de 1 a 5. */
  box: number;
  dueAt: string;
  createdAt: string;
  topic: { id: string; name: string };
  /** Solo viene en el repaso mezclado de todas las materias. */
  subject?: { id: string; name: string; color: string | null };
  source: {
    quote: string;
    page: number;
    materialId: string;
    materialName: string;
    materialType: "text" | "pdf" | "image";
  };
}

export type TutorOutcome = "grounded" | "not_in_material" | "unverified";

/** Cita verificada de una respuesta del tutor; `ref` es el número que aparece como [n] en el texto. */
export interface TutorCitation {
  ref: number;
  quote: string;
  page: number;
  materialId: string;
  materialName: string;
  materialType: "text" | "pdf" | "image";
}

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Las respuestas nacen "pendiente" y pasan a "listo" o "error". */
  status: "pendiente" | "procesando" | "listo" | "error";
  outcome: TutorOutcome | null;
  /** Conocimiento general del modelo: no viene de los apuntes y no está verificado. */
  general: string | null;
  /** Resumen de internet con las páginas de donde salió; no viene de los apuntes. */
  web: { answer: string; sources: Array<{ title: string; url: string }> } | null;
  citations: TutorCitation[];
  errorMessage: string | null;
  createdAt: string;
}

export interface TutorConversation {
  id: string;
  subjectId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount?: number;
}

export interface FlashcardStats {
  total: number;
  /** Tarjetas que ya toca repasar. */
  due: number;
  /** Cuántas hay en cada caja (posición 0 = caja 1). */
  byBox: number[];
  /** Cuándo vence la próxima que aún no toca; null si no queda ninguna. */
  nextDueAt: string | null;
}

export type TopicStatus = "sin_datos" | "debil" | "en_progreso" | "dominado";

export interface TopicProgress {
  id: string;
  name: string;
  /** De 0 a 1; null mientras no haya respuestas suficientes para medirlo. */
  mastery: number | null;
  status: TopicStatus;
  evidenceCount: number;
  quizAnswers: number;
  cardReviews: number;
  questionCount: number;
  cardCount: number;
  lastActivityAt: string | null;
}

export type Recommendation =
  | { type: "tarjetas_vencidas"; message: string; count: number }
  | { type: "tema_debil"; message: string; topicId: string; topicName: string; mastery: number; questionCount: number }
  | { type: "mas_datos"; message: string; topicId: string; topicName: string; missing: number; questionCount: number }
  | { type: "al_dia"; message: string };

export interface SubjectProgress {
  overall: { mastery: number | null; status: TopicStatus; evidenceCount: number };
  topics: TopicProgress[];
  quizzes: { finished: number; averagePercent: number | null; lastPercent: number | null };
  flashcards: { total: number; due: number };
  recommendations: Recommendation[];
  /** Respuestas mínimas para mostrar el dominio de un tema. */
  minEvidence: number;
}

/** Datos del inicio además de las materias (GET /dashboard). */
export interface Dashboard {
  /** Días con estudio, "YYYY-MM-DD" en la zona horaria del estudiante. */
  studiedDays: string[];
  weakTopic: { subjectId: string; subjectName: string; topicName: string; mastery: number } | null;
}

export interface ExamPlanTopic {
  id: string;
  name: string;
  /** De 0 a 1, o null si aún faltan respuestas para medirlo. */
  mastery: number | null;
  questionCount: number;
  cardCount: number;
  doneToday: boolean;
}

export interface ExamPlan {
  topics: ExamPlanTopic[];
  /** Preguntas de toda la materia, para el simulacro. */
  questionCount: number;
}

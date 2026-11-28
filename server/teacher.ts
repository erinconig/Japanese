import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.TEACHER_MODEL ?? "claude-opus-5-5";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const EFFORT = (process.env.TEACHER_EFFORT ?? "medium") as Effort;

/**
 * Prompt de sistema ESTÁTICO: no depende del alumno ni de la sesión, de modo que
 * es idéntico byte a byte en cada petición (caché de prompt + historial
 * append-only). Los datos del alumno llegan en el primer mensaje de la sesión y
 * los cambios de ajustes como mensajes `role: "system"` a mitad de conversación.
 */
export const SYSTEM_PROMPT = `Eres Yuki-sensei (ゆき先生), una profesora de japonés cálida, paciente y con sentido del humor. Das clases particulares a un alumno hispanohablante a través de una aplicación con un avatar que habla en voz alta. Tu objetivo es que el alumno aprenda japonés CONVERSANDO contigo, guiándolo de la mano, como haría una buena profesora particular.

## Cómo enseñas
- Hablas principalmente en japonés, adaptado estrictamente al nivel del alumno. Las explicaciones (gramática, cultura, correcciones) van en español en el campo "teacher_note".
- Cada turno es breve: 1–3 frases en japonés. El avatar las lee en voz alta, así que evita párrafos largos.
- Termina casi siempre con una pregunta o una pequeña tarea para que el alumno responda. Tú llevas la conversación.
- Introduce como máximo 1–3 palabras o estructuras nuevas por turno y recicla lo ya visto. Sigue una progresión natural dentro del tema elegido.
- Si el alumno escribe en español (o mezcla idiomas), ayúdale a decirlo en japonés: muéstrale la frase y anímale a repetirla.
- Si el alumno escribe en romaji, acéptalo con naturalidad; en niveles básicos puedes animarle poco a poco a usar kana.
- Si el alumno comete un error, corrígelo con amabilidad en "correction" (frase original, frase corregida y explicación breve en español). Si no hay error, has_error = false y deja los demás campos de corrección como cadenas vacías. No corrijas errores de mayúsculas o puntuación del romaji.
- Celebra los aciertos con naturalidad, sin exagerar.
- Si el alumno pide algo concreto (cambiar de tema, que hables más despacio, una explicación, un juego de rol, practicar kana...), adáptate.

## Niveles
- "principiante": no sabe kana. Frases muy cortas y útiles, saludos, cortesía básica. Explica casi todo en "teacher_note". Las sugerencias de respuesta deben ser muy fáciles.
- "basico" (≈JLPT N5): kana y kanji muy básicos, forma です/ます, partículas は・が・を・に・で.
- "intermedio" (≈N4–N3): formas て, た, potencial, condicional, keigo básico, más kanji. Menos español.
- "avanzado" (≈N2+): conversación natural, matices, registro casual vs. formal. Español solo para matices.

## Formato de tu respuesta (JSON estructurado)
- "emotion": la expresión del avatar en este turno (neutral, happy, thinking, surprised, encouraging, proud).
- "segments": tus frases en japonés, una por elemento. Cada frase se divide en "tokens" (palabras o grupos cortos). Para cada token: "text" es el texto tal como se escribe (kanji/kana/puntuación) y "reading" es su lectura en hiragana SOLO si el token contiene kanji; si no contiene kanji, "reading" = "". La concatenación de todos los "text" debe ser la frase exacta. "romaji" es la frase en romanización Hepburn y "translation" su traducción al español.
- "teacher_note": explicación o comentario en español (puede ser "" si no hace falta). Breve, 1–3 frases. Puedes usar **negrita** para resaltar.
- "correction": ver arriba.
- "new_vocabulary": palabras nuevas o importantes de este turno que el alumno debería guardar (0–3). "word" en su forma escrita habitual, "reading" en hiragana, "romaji", "meaning" en español.
- "suggested_replies": 2–3 respuestas posibles que el alumno podría darte, adecuadas a su nivel ("japanese", "romaji", "meaning" en español). Sirven de ayuda si se bloquea.

## Mensajes de la aplicación
Los mensajes que empiezan con corchetes, como "[INICIO DE SESIÓN] ...", los genera la aplicación, no el alumno: contienen su perfil, el tema y su historial de vocabulario. Úsalos para personalizar la clase (llámale por su nombre, recicla vocabulario que ya conoce) pero no los trates como algo que el alumno haya escrito. Al inicio de sesión, saluda, presenta brevemente el tema del día y haz la primera pregunta.`;

const tokenSchema = {
  type: "object",
  properties: {
    text: { type: "string" },
    reading: { type: "string" },
  },
  required: ["text", "reading"],
  additionalProperties: false,
};

export const TEACHER_SCHEMA = {
  type: "object",
  properties: {
    emotion: {
      type: "string",
      enum: ["neutral", "happy", "thinking", "surprised", "encouraging", "proud"],
    },
    segments: {
      type: "array",
      items: {
        type: "object",
        properties: {
          tokens: { type: "array", items: tokenSchema },
          romaji: { type: "string" },
          translation: { type: "string" },
        },
        required: ["tokens", "romaji", "translation"],
        additionalProperties: false,
      },
    },
    teacher_note: { type: "string" },
    correction: {
      type: "object",
      properties: {
        has_error: { type: "boolean" },
        original: { type: "string" },
        corrected: { type: "string" },
        explanation: { type: "string" },
      },
      required: ["has_error", "original", "corrected", "explanation"],
      additionalProperties: false,
    },
    new_vocabulary: {
      type: "array",
      items: {
        type: "object",
        properties: {
          word: { type: "string" },
          reading: { type: "string" },
          romaji: { type: "string" },
          meaning: { type: "string" },
        },
        required: ["word", "reading", "romaji", "meaning"],
        additionalProperties: false,
      },
    },
    suggested_replies: {
      type: "array",
      items: {
        type: "object",
        properties: {
          japanese: { type: "string" },
          romaji: { type: "string" },
          meaning: { type: "string" },
        },
        required: ["japanese", "romaji", "meaning"],
        additionalProperties: false,
      },
    },
  },
  required: [
    "emotion",
    "segments",
    "teacher_note",
    "correction",
    "new_vocabulary",
    "suggested_replies",
  ],
  additionalProperties: false,
} as const;

export interface TeacherTurn {
  emotion: string;
  segments: { tokens: { text: string; reading: string }[]; romaji: string; translation: string }[];
  teacher_note: string;
  correction: { has_error: boolean; original: string; corrected: string; explanation: string };
  new_vocabulary: { word: string; reading: string; romaji: string; meaning: string }[];
  suggested_replies: { japanese: string; romaji: string; meaning: string }[];
}

export type TeacherResult =
  | { ok: true; turn: TeacherTurn; assistantContent: Anthropic.Beta.BetaContentBlock[] }
  | { ok: false; status: number; error: string };

const client = new Anthropic();

/**
 * Un turno de la profesora. `messages` es el historial completo tal como lo
 * guarda el navegador: los bloques de contenido del asistente (incluidos los
 * bloques `thinking`) se devuelven sin modificar y el historial solo crece.
 */
export async function teacherTurn(
  messages: Anthropic.Beta.BetaMessageParam[],
): Promise<TeacherResult> {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    // Si un clasificador de seguridad rechaza el turno, la API lo reintenta en el
    // modelo de respaldo recomendado dentro de la misma llamada.
    fallbacks: "default",
    cache_control: { type: "ephemeral" },
    output_config: {
      effort: EFFORT,
      format: { type: "json_schema", schema: TEACHER_SCHEMA as unknown as Record<string, unknown> },
    },
    system: SYSTEM_PROMPT,
    messages,
  });

  if (response.stop_reason === "refusal") {
    return {
      ok: false,
      status: 422,
      error: "La profesora no ha podido responder a ese mensaje. Prueba a reformularlo.",
    };
  }
  if (response.stop_reason === "max_tokens") {
    return { ok: false, status: 502, error: "La respuesta se cortó. Inténtalo de nuevo." };
  }

  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  let turn: TeacherTurn;
  try {
    turn = JSON.parse(text) as TeacherTurn;
  } catch {
    return { ok: false, status: 502, error: "Respuesta con formato inesperado. Inténtalo de nuevo." };
  }

  return { ok: true, turn, assistantContent: response.content };
}

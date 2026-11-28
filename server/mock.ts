import type Anthropic from "@anthropic-ai/sdk";
import type { TeacherTurn } from "./teacher.ts";

/**
 * Respuestas de ejemplo para probar la interfaz sin clave de API
 * (MOCK_TEACHER=1). No hay ninguna IA detrás: las frases rotan en orden.
 */
const TURNS: TeacherTurn[] = [
  {
    emotion: "happy",
    segments: [
      {
        tokens: [{ text: "こんにちは", reading: "" }, { text: "！", reading: "" }],
        romaji: "Konnichiwa!",
        translation: "¡Hola!",
      },
      {
        tokens: [
          { text: "わたし", reading: "" },
          { text: "は", reading: "" },
          { text: "ゆき", reading: "" },
          { text: "です", reading: "" },
          { text: "。", reading: "" },
        ],
        romaji: "Watashi wa Yuki desu.",
        translation: "Yo soy Yuki.",
      },
      {
        tokens: [
          { text: "お", reading: "" },
          { text: "名前", reading: "なまえ" },
          { text: "は", reading: "" },
          { text: "？", reading: "" },
        ],
        romaji: "O-namae wa?",
        translation: "¿Y tu nombre?",
      },
    ],
    teacher_note:
      "Hoy practicamos **presentaciones**. Para decir tu nombre usa la estructura **わたしは ___ です** (watashi wa ___ desu).",
    correction: { has_error: false, original: "", corrected: "", explanation: "" },
    new_vocabulary: [
      { word: "こんにちは", reading: "こんにちは", romaji: "konnichiwa", meaning: "hola / buenas tardes" },
      { word: "名前", reading: "なまえ", romaji: "namae", meaning: "nombre" },
    ],
    suggested_replies: [
      { japanese: "わたしはエミリオです。", romaji: "Watashi wa Emilio desu.", meaning: "Soy Emilio." },
      { japanese: "はじめまして！", romaji: "Hajimemashite!", meaning: "¡Encantado!" },
    ],
  },
  {
    emotion: "encouraging",
    segments: [
      {
        tokens: [
          { text: "いい", reading: "" },
          { text: "です", reading: "" },
          { text: "ね", reading: "" },
          { text: "！", reading: "" },
        ],
        romaji: "Ii desu ne!",
        translation: "¡Muy bien!",
      },
      {
        tokens: [
          { text: "どこ", reading: "" },
          { text: "から", reading: "" },
          { text: "来", reading: "き" },
          { text: "ました", reading: "" },
          { text: "か", reading: "" },
          { text: "？", reading: "" },
        ],
        romaji: "Doko kara kimashita ka?",
        translation: "¿De dónde vienes?",
      },
    ],
    teacher_note: "Casi perfecto. Fíjate en la partícula **は** (se lee *wa*) detrás de わたし.",
    correction: {
      has_error: true,
      original: "わたしわエミリオです",
      corrected: "わたしはエミリオです",
      explanation: "La partícula de tema se escribe は aunque se pronuncie «wa».",
    },
    new_vocabulary: [{ word: "どこ", reading: "どこ", romaji: "doko", meaning: "dónde" }],
    suggested_replies: [
      { japanese: "スペインから来ました。", romaji: "Supein kara kimashita.", meaning: "Vengo de España." },
      { japanese: "メキシコから来ました。", romaji: "Mekishiko kara kimashita.", meaning: "Vengo de México." },
    ],
  },
];

let i = 0;

export function mockTurn(_messages: Anthropic.Beta.BetaMessageParam[]) {
  const turn = TURNS[i++ % TURNS.length];
  return { turn, assistantContent: [{ type: "text", text: JSON.stringify(turn) }] };
}

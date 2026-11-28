import Anthropic from "@anthropic-ai/sdk";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODEL, teacherTurn } from "./teacher.ts";
import { mockTurn } from "./mock.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const MOCK = process.env.MOCK_TEACHER === "1";

const app = express();
app.use(express.json({ limit: "4mb" }));
app.use(express.static(path.join(here, "..", "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: MOCK ? "mock" : MODEL });
});

function isValidHistory(messages: unknown): messages is Anthropic.Beta.BetaMessageParam[] {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 2000) return false;
  if (messages[0]?.role !== "user") return false;
  return messages.every(
    (m) =>
      m &&
      typeof m === "object" &&
      ["user", "assistant", "system"].includes(m.role) &&
      (typeof m.content === "string" || Array.isArray(m.content)),
  );
}

app.post("/api/chat", async (req, res) => {
  const { messages } = req.body ?? {};
  if (!isValidHistory(messages)) {
    res.status(400).json({ error: "Historial de conversación no válido." });
    return;
  }

  if (MOCK) {
    res.json(mockTurn(messages));
    return;
  }

  try {
    const result = await teacherTurn(messages);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ turn: result.turn, assistantContent: result.assistantContent });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      res.status(500).json({ error: "Falta la clave de API o no es válida (ANTHROPIC_API_KEY)." });
    } else if (error instanceof Anthropic.RateLimitError) {
      res.status(429).json({ error: "Demasiadas peticiones. Espera un momento y vuelve a intentarlo." });
    } else if (error instanceof Anthropic.BadRequestError) {
      console.error("Bad request:", error.message);
      res.status(400).json({ error: "La petición no es válida. Prueba a empezar una lección nueva." });
    } else if (error instanceof Anthropic.APIError) {
      console.error(`API error ${error.status}:`, error.message);
      res.status(502).json({ error: "El servicio no está disponible ahora mismo. Inténtalo de nuevo." });
    } else {
      console.error(error);
      res.status(500).json({ error: "Error inesperado en el servidor." });
    }
  }
});

app.listen(PORT, () => {
  console.log(`ゆき先生 lista en http://localhost:${PORT}  (${MOCK ? "modo simulado" : MODEL})`);
});

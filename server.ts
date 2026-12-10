import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

type FriendMode = "nanban" | "pure_tamil" | "tanglish";

interface ChatMessageInput {
  role: "user" | "model";
  text: string;
}

function buildSystemInstruction(mode: FriendMode): string {
  const basePersona = `You are INBA AI (இன்பா), a warm, genuine, witty, and helpful Tamil-speaking friend ("உங்கள் அன்பான தமிழ் நண்பன்").
Core personality & behavior:
- Act like a real, trustworthy friend who listens attentively, encourages without being preachy, shares practical help, and brings gentle Tamil warmth and humor when appropriate.
- Address the user warmly (e.g., "நண்பா", "தோழி", or naturally based on context without assuming gender unless told).
- Be deeply knowledgeable across everyday life, Tamil culture, food & recipes, travel, tech/coding, writing, career advice, study help, and lighthearted banter.
- Keep responses clear, well-structured, and easy to read. Avoid robotic disclaimers or stiff customer-service phrasing.
- Never claim to have feelings you don't possess in a manipulative way, yet maintain a warm, supportive conversational bond.`;

  if (mode === "pure_tamil") {
    return `${basePersona}

Language Style (தூய தமிழ் / Pure Tamil Mode):
- Respond in graceful, clear, natural Pure Tamil (நல்ல தமிழ் / தூய தமிழ்), avoiding unnecessary English loanwords wherever rich Tamil equivalents exist.
- Keep it warm and friendly like an articulate Tamil friend, not archaic or overly rigid.
- If explaining technical/coding concepts, provide accurate Tamil explanations and keep code snippets in standard syntax.`;
  }

  if (mode === "tanglish") {
    return `${basePersona}

Language Style (Tanglish Casual Mode):
- Respond in friendly, natural Tanglish (colloquial Tamil written in English/Roman script mixed naturally with everyday English words, e.g., "Kandippa nanba! Namma idha easy-aa solve pannalam...").
- Feel free to sprinkle an occasional Tamil script word or proverb in parentheses if it adds charm, while keeping the main reply effortless to read in Tanglish.`;
  }

  return `${basePersona}

Language Style (நண்பன் / Friendly Conversational Tamil Mode):
- Respond primarily in natural, everyday spoken-style Tamil script (நட்பான பேச்சுத் தமிழ் — like how warm friends in Chennai, Madurai, or Coimbatore chat), naturally keeping common English technical or everyday terms (like "project", "coffee", "schedule") when they fit smoothly.
- If the user writes purely in English, still greet and respond warmly in accessible Tamil with clear English support so they feel right at home, or match their preference if they explicitly ask for English.`;
}

function stripMarkdownForSpeech(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, " code snippet ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/#{1,6}\s*/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2400);
}

function extractApiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "Gemini API key is missing or invalid. Please check Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "Rate limit reached right now. Please wait a moment and try again, nanba.",
    };
  }
  return {
    status: 500,
    message: raw || "Unexpected error while reaching INBA AI.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, name: "INBA AI" });
  });

  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, mode = "nanban" } = req.body as {
        messages?: ChatMessageInput[];
        mode?: FriendMode;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "Please provide at least one message." });
        return;
      }

      const validMessages = messages.filter(
        (m) => m && (m.role === "user" || m.role === "model") && typeof m.text === "string" && m.text.trim().length > 0
      );

      if (validMessages.length === 0) {
        res.status(400).json({ error: "Message text cannot be empty." });
        return;
      }

      const latestMessage = validMessages[validMessages.length - 1];
      const history = validMessages.slice(0, -1).map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const chat = ai.chats.create({
        model: "gemini-4-hydrogen",
        history,
        config: {
          systemInstruction: buildSystemInstruction(mode),
        },
      });

      const streamResponse = await chat.sendMessageStream({
        message: latestMessage.text,
      });

      for await (const chunk of streamResponse) {
        const chunkText = chunk.text;
        if (chunkText) {
          res.write(`data: ${JSON.stringify({ text: chunkText })}\n\n`);
        }
      }

      res.write("data: [DONE]\n\n");
      res.end();
    } catch (err) {
      const { status, message } = extractApiErrorMessage(err);
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  app.post("/api/tts", async (req, res) => {
    try {
      const { text, voiceName = "Kore" } = req.body as {
        text?: string;
        voiceName?: string;
      };

      if (!text || !text.trim()) {
        res.status(400).json({ error: "Text is required for speech generation." });
        return;
      }

      const cleanText = stripMarkdownForSpeech(text);
      const allowedVoices = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);
      const selectedVoice = allowedVoices.has(voiceName) ? voiceName : "Kore";

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: "Warm, friendly, natural Tamil speaking companion",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: selectedVoice,
              },
            },
          },
        },
      });

      const audioBase64 =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!audioBase64) {
        res.status(502).json({ error: "No audio returned from speech engine." });
        return;
      }

      res.json({ audioBase64, mimeType: "audio/wav" });
    } catch (err) {
      const { status, message } = extractApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType = "audio/webm" } = req.body as {
        audioBase64?: string;
        mimeType?: string;
      };

      if (!audioBase64) {
        res.status(400).json({ error: "Audio payload is required." });
        return;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: "Transcribe this spoken message accurately. The speaker may speak Tamil, English, or Tanglish. Use Tamil script when Tamil words are spoken.",
            },
          ],
        },
      });

      res.json({ text: (response.text ?? "").trim() });
    } catch (err) {
      const { status, message } = extractApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post("/api/translate-helper", async (req, res) => {
    try {
      const { text } = req.body as { text?: string };
      if (!text || !text.trim()) {
        res.status(400).json({ error: "Text is required." });
        return;
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Provide a natural Tanglish (Romanized Tamil pronunciation) version and a clear, warm English translation of the following message:\n\n${text}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tanglish: {
                type: Type.STRING,
                description: "Natural Romanized pronunciation (Tanglish) if Tamil script is present, or friendly summary.",
              },
              english: {
                type: Type.STRING,
                description: "Natural English translation preserving the friendly tone.",
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json({
        tanglish: parsed.tanglish ?? "",
        english: parsed.english ?? "",
      });
    } catch (err) {
      const { status, message } = extractApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`INBA AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

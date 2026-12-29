import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_TYPES = new Set([
  "Instagram Caption",
  "YouTube Script",
  "10-Second Script",
  "Blog Article",
  "Story Writing",
  "Product Description",
  "Social Media Post",
  "Idea Generator",
]);

const ALLOWED_TONES = new Set([
  "Professional",
  "Creative",
  "Funny",
  "Friendly",
  "Emotional",
]);

const ALLOWED_LENGTHS = new Set(["Short", "Medium", "Long"]);

const LENGTH_GUIDANCE: Record<string, string> = {
  Short: "Keep the piece concise and punchy (roughly 60-140 words).",
  Medium: "Provide a balanced, well-developed piece (roughly 180-350 words).",
  Long: "Deliver an in-depth, comprehensive piece with rich detail (roughly 450-800 words).",
};

const FORMAT_GUIDANCE: Record<string, string> = {
  "Instagram Caption":
    "Write a scroll-stopping opening hook, crisp spacing, a natural call to action, and 5-8 relevant hashtags at the end.",
  "YouTube Script":
    "Structure cleanly with Hook (0-15s), Intro, Main Talking Points with visual/B-roll cues, and Outro/CTA.",
  "10-Second Script":
    "Write a tight 10-second spoken script (22 to 28 spoken words total) broken into 3 rapid beats with timecodes: [0-3s] Hook, [3-7s] Core Message, and [7-10s] Call to Action.",
  "Blog Article":
    "Include an engaging title, brief introduction, clear subheadings, scannable takeaways, and a strong conclusion.",
  "Story Writing":
    "Craft vivid sensory detail, natural pacing, strong voice, and a memorable ending.",
  "Product Description":
    "Lead with a benefit-driven headline, short persuasive narrative, scannable key benefits, and a clear call to action.",
  "Social Media Post":
    "Open with a sharp hook, share a clear insight or story with readable line breaks, and close with a conversation starter.",
  "Idea Generator":
    "Provide 8 distinct, original, ready-to-execute content angles with a brief headline and 1-sentence angle for each.",
};

const CATEGORY_GUIDANCE: Record<string, string> = {
  "Horror & Suspense":
    "Genre: Horror & Suspense. Build eerie atmosphere, slow-burn tension, vivid sensory dread, and haunting dark-mood visuals.",
  "Cartoons & Animation":
    "Genre: Cartoons & Animation. Use playful character energy, expressive visual gags, colorful storytelling, and animated scene pacing.",
  "Funny & Comedy":
    "Genre: Funny & Comedy. Lead with sharp comedic timing, relatable absurdity, witty callbacks, and a crisp punchline.",
  "UGC & Creator Ads":
    "Genre: UGC & Creator Ads. Write in authentic first-person creator style with a thumb-stopping problem hook, real-life demo feel, social proof, and direct CTA.",
  "Tech & AI":
    "Genre: Tech & AI. Highlight crisp innovation, practical real-world impact, and forward-looking clarity without buzzword fluff.",
  "Gaming & Esports":
    "Genre: Gaming & Esports. Use high-energy community voice, competitive hype, clutch moments, and gamer culture familiarity.",
  "Motivation & Mindset":
    "Genre: Motivation & Mindset. Deliver grounded conviction, vivid contrast, memorable takeaways, and an inspiring push to act.",
  "Education & Explainer":
    "Genre: Education & Explainer. Break complex ideas into crystal-clear steps, concrete analogies, and memorable key points.",
  "Lifestyle & Travel":
    "Genre: Lifestyle & Travel. Evoke sensory scenes, aesthetic warmth, personal discovery, and aspirational moments.",
};

let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("MISSING_API_KEY");
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedAi;
}

function getAudioGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("MISSING_API_KEY");
  }
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedAudioAi;
}

function formatUpstreamError(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string; code?: string };
  const rawMessage = err?.message || "Generation failed";

  if (rawMessage === "MISSING_API_KEY") {
    return {
      status: 500,
      message:
        "Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (err?.status === 403 || rawMessage.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message:
        "API key permission denied. Please verify your GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (err?.status === 400 || rawMessage.includes("API_KEY_INVALID")) {
    return {
      status: 400,
      message:
        "The configured Gemini API key appears invalid. Please check Settings > Secrets.",
    };
  }
  if (err?.status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Rate limit reached for the Gemini API. Please wait a moment and try again.",
    };
  }
  return {
    status: 500,
    message: "Unable to generate content right now. Please try again in a moment.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.post("/api/generate", async (req, res) => {
    const {
      type = "Instagram Caption",
      category = "General",
      tone = "Professional",
      length = "Medium",
      audience = "General Readers",
      prompt,
    } = req.body ?? {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "Please enter a topic before generating content." });
      return;
    }

    const cleanType = ALLOWED_TYPES.has(type) ? type : "Social Media Post";
    const cleanCategory =
      typeof category === "string" && category.trim()
        ? category.trim().slice(0, 80)
        : "General";
    const cleanTone = ALLOWED_TONES.has(tone) ? tone : "Professional";
    const cleanLength = ALLOWED_LENGTHS.has(length) ? length : "Medium";
    const cleanAudience =
      typeof audience === "string" && audience.trim()
        ? audience.trim().slice(0, 120)
        : "General Readers";
    const cleanPrompt = prompt.trim().slice(0, 4000);

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }

    const categoryLine =
      cleanCategory !== "General"
        ? CATEGORY_GUIDANCE[cleanCategory] ||
          `Genre/Category: ${cleanCategory}. Embody the authentic style, tropes, and pacing of ${cleanCategory}.`
        : "";

    const systemInstruction = [
      "You are an expert editorial writer and content strategist for AI HUB.",
      `Content format: ${cleanType}. ${FORMAT_GUIDANCE[cleanType] || ""}`,
      categoryLine,
      `Writing tone: ${cleanTone}. Keep the voice natural, human, and authentic.`,
      `Target audience: ${cleanAudience}. Tailor vocabulary, references, and framing to resonate directly with this audience.`,
      cleanType === "10-Second Script"
        ? "Length requirement: Keep total spoken lines strictly within 22-28 words so it reads smoothly in 10 seconds."
        : `Length requirement: ${LENGTH_GUIDANCE[cleanLength]}`,
      "Output clean, ready-to-use prose without meta-commentary, preamble, or wrapping quotation marks.",
    ]
      .filter(Boolean)
      .join("\n");

    const categoryPrefix =
      cleanCategory !== "General" ? ` in the ${cleanCategory} category` : "";
    const userInput = `Create a ${cleanLength.toLowerCase()}-length ${cleanType}${categoryPrefix} in a ${cleanTone.toLowerCase()} tone for ${cleanAudience} about:\n\n${cleanPrompt}`;

    const wantsStream = req.headers.accept?.includes("text/event-stream");

    if (!wantsStream) {
      try {
        const interaction = await ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: userInput,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: "minimal" },
          store: false,
        });
        res.json({ content: interaction.output_text ?? "" });
      } catch (err) {
        const formatted = formatUpstreamError(err);
        res.status(formatted.status).json({ error: formatted.message });
      }
      return;
    }

    req.socket?.setNoDelay?.(true);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    let clientClosed = false;
    req.on("close", () => {
      clientClosed = true;
    });

    try {
      const stream = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        input: userInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "minimal" },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (clientClosed) break;
        if (
          event.event_type === "step.delta" &&
          event.delta.type === "text" &&
          event.delta.text
        ) {
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }

      if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    } catch (err) {
      if (!clientClosed) {
        const formatted = formatUpstreamError(err);
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  app.post("/api/video-storyboard", async (req, res) => {
    const {
      tone = "Creative",
      category = "General",
      targetDuration = 10,
      audience = "General Readers",
      dimension = "2D",
      prompt,
    } = req.body ?? {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      res.status(400).json({ error: "Please enter a video topic before generating." });
      return;
    }

    const cleanTone = ALLOWED_TONES.has(tone) ? tone : "Creative";
    const cleanCategory =
      typeof category === "string" && category.trim()
        ? category.trim().slice(0, 80)
        : "General";
    const allowedDurations = new Set([10, 20, 30, 60, 120, 300, 600]);
    const cleanDuration = allowedDurations.has(Number(targetDuration))
      ? Number(targetDuration)
      : 10;
    const allowedDimensions = new Set(["1D", "2D", "3D", "4D"]);
    const cleanDimension = allowedDimensions.has(dimension) ? dimension : "2D";
    const cleanAudience =
      typeof audience === "string" && audience.trim()
        ? audience.trim().slice(0, 120)
        : "General Readers";
    const cleanPrompt = prompt.trim().slice(0, 3000);

    const sceneCountMap: Record<number, number> = {
      10: 3,
      20: 5,
      30: 6,
      60: 8,
      120: 10,
      300: 12,
      600: 16,
    };
    const narrationGuideMap: Record<number, string> = {
      10: "6 to 9 words",
      20: "10 to 14 words",
      30: "12 to 16 words",
      60: "18 to 26 words",
      120: "25 to 38 words",
      300: "45 to 65 words",
      600: "60 to 85 words",
    };
    const sceneCount = sceneCountMap[cleanDuration] ?? 6;
    const narrationWordsGuide = narrationGuideMap[cleanDuration] ?? "12 to 16 words";
    const durationLabel =
      cleanDuration >= 60
        ? `${cleanDuration / 60} minute${cleanDuration > 60 ? "s" : ""} (${cleanDuration} seconds)`
        : `${cleanDuration} seconds`;

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }

    const dimensionContext: Record<string, string> = {
      "1D": "Visual style is 1D Linear Minimalism: clean horizontal pacing, crisp pulse lines, focused editorial statements.",
      "2D": "Visual style is 2D Flat Motion Graphics: energetic layered vector aesthetics, bold contrast, punchy pacing.",
      "3D": "Visual style is 3D Spatial Depth: dimensional perspective, architectural framing, immersive volumetric mood.",
      "4D": "Visual style is 4D Hyper-Temporal: evolving time-warp transitions, futuristic spatial depth, visionary narrative.",
    };

    const videoCategoryLine =
      cleanCategory !== "General"
        ? CATEGORY_GUIDANCE[cleanCategory] ||
          `Genre/Category: ${cleanCategory}. Match scene colors, tension/energy, and narration to ${cleanCategory}.`
        : "";

    try {
      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        system_instruction: [
          "You are a creative video director and motion designer for AI HUB.",
          dimensionContext[cleanDimension] || "",
          videoCategoryLine,
          `Create a cohesive ${sceneCount}-scene ${cleanDimension} motion-graphics video storyboard (${durationLabel} total) tailored for ${cleanAudience} in a ${cleanTone.toLowerCase()} tone.`,
          "Each scene must have:",
          "- headline: short punchy on-screen title (3 to 6 words)",
          "- caption: concise supporting subtitle (6 to 12 words)",
          `- narration: natural spoken voiceover (${narrationWordsGuide}, plain text, no stage directions)`,
          "- bgHex: a clean, high-contrast dark or rich muted background hex color matching the category mood (e.g. #171329, #1A0B0E for horror, #1E293B, #18181B, #312E81) so white text is clearly legible",
          "- accentHex: a vibrant complementary accent hex color matching the category mood (e.g. #A78BFA, #EF4444 for horror, #38BDF8, #34D399, #FBBF24, #F472B6)",
          "- motion: one of 'zoom', 'pan', 'slide', 'fade'",
          `- durationSec: positive number so all scenes sum to ~${cleanDuration} seconds`,
        ]
          .filter(Boolean)
          .join("\n"),
        input: `Create a ${durationLabel}, ${sceneCount}-scene${cleanCategory !== "General" ? ` ${cleanCategory}` : ""} video storyboard about:\n\n${cleanPrompt}`,
        generation_config: { thinking_level: "minimal" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              scenes: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    headline: { type: "string" },
                    caption: { type: "string" },
                    narration: { type: "string" },
                    bgHex: { type: "string" },
                    accentHex: { type: "string" },
                    motion: { type: "string" },
                    durationSec: { type: "integer" },
                  },
                  required: [
                    "headline",
                    "caption",
                    "narration",
                    "bgHex",
                    "accentHex",
                    "motion",
                    "durationSec",
                  ],
                },
              },
            },
            required: ["title", "scenes"],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawJson) as {
        title?: string;
        scenes?: Array<{
          headline?: string;
          caption?: string;
          narration?: string;
          bgHex?: string;
          accentHex?: string;
          motion?: string;
          durationSec?: number;
        }>;
      };

      const validMotions = new Set(["zoom", "pan", "slide", "fade"]);
      const rawScenes = (parsed.scenes ?? []).slice(0, 20).map((s) => ({
        headline: String(s.headline || "Scene").slice(0, 80),
        caption: String(s.caption || "").slice(0, 180),
        narration: String(s.narration || s.caption || "").slice(0, 900),
        bgHex: /^#[0-9A-Fa-f]{6}$/.test(s.bgHex || "") ? s.bgHex! : "#171329",
        accentHex: /^#[0-9A-Fa-f]{6}$/.test(s.accentHex || "")
          ? s.accentHex!
          : "#A78BFA",
        motion: (validMotions.has(s.motion || "") ? s.motion : "zoom") as
          | "zoom"
          | "pan"
          | "slide"
          | "fade",
        durationSec: Math.max(2, Number(s.durationSec) || cleanDuration / sceneCount),
      }));

      if (rawScenes.length === 0) {
        throw new Error("Storyboard contained no scenes.");
      }

      const rawTotal = rawScenes.reduce((acc, s) => acc + s.durationSec, 0);
      const scale = cleanDuration / Math.max(1, rawTotal);
      const safeScenes = rawScenes.map((s) => ({
        ...s,
        durationSec: Number((s.durationSec * scale).toFixed(2)),
      }));

      res.json({
        title: String(parsed.title || "AI HUB Video").slice(0, 100),
        scenes: safeScenes,
      });
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/video-voice", async (req, res) => {
    const {
      narration,
      voice = "Kore",
      tone = "Friendly",
      language = "en-US",
      style = "",
    } = req.body ?? {};
    if (typeof narration !== "string" || !narration.trim()) {
      res.status(400).json({ error: "Narration text is required for voiceover." });
      return;
    }

    const allowedVoices = new Set(["Kore", "Puck", "Charon", "Fenrir", "Zephyr"]);
    const allowedLanguages = new Set([
      "en-US",
      "en-GB",
      "en-IN",
      "hi-IN",
      "es-ES",
      "fr-FR",
      "de-DE",
      "ja-JP",
      "pt-BR",
    ]);
    const cleanVoice = allowedVoices.has(voice) ? voice : "Kore";
    const cleanLanguage = allowedLanguages.has(language) ? language : "en-US";
    const cleanStyle =
      typeof style === "string" && style.trim()
        ? style.trim().slice(0, 200)
        : `${String(tone).toLowerCase()}, crisp, engaging video narrator`;
    const cleanText = narration.trim().slice(0, 4000);

    let audioAi: GoogleGenAI;
    try {
      audioAi = getAudioGeminiClient();
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style: cleanStyle,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: cleanLanguage,
              voice: cleanVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Voiceover audio could not be synthesized." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      });
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/voice-preview", async (req, res) => {
    const {
      voice = "Kore",
      language = "en-US",
      style = "Clear, warm studio narrator",
    } = req.body ?? {};

    const allowedVoices = new Set(["Kore", "Puck", "Charon", "Fenrir", "Zephyr"]);
    const allowedLanguages = new Set([
      "en-US",
      "en-GB",
      "en-IN",
      "hi-IN",
      "es-ES",
      "fr-FR",
      "de-DE",
      "ja-JP",
      "pt-BR",
    ]);
    const cleanVoice = allowedVoices.has(voice) ? voice : "Kore";
    const cleanLanguage = allowedLanguages.has(language) ? language : "en-US";
    const cleanStyle =
      typeof style === "string" && style.trim()
        ? style.trim().slice(0, 180)
        : "Clear, warm studio narrator";

    const sampleTextByLang: Record<string, string> = {
      "hi-IN": "नमस्ते, एआई हब वॉइस स्टूडियो में आपका स्वागत है। आइए आपकी कहानी को आवाज़ दें।",
      "es-ES": "Hola, bienvenido a AI HUB Studio. Demos vida a tu historia hoy.",
      "fr-FR": "Bonjour, bienvenue dans AI HUB Studio. Donnons vie à votre histoire.",
      "de-DE": "Hallo, willkommen im AI HUB Studio. Lassen Sie uns Ihre Geschichte zum Leben erwecken.",
      "ja-JP": "こんにちは、AI HUB スタジオへようこそ。あなたの物語に命を吹き込みましょう。",
      "pt-BR": "Olá, bem-vindo ao AI HUB Studio. Vamos dar vida à sua história hoje.",
    };
    const sampleText =
      sampleTextByLang[cleanLanguage] ||
      "Welcome to AI HUB Voiceover Studio. Let's bring your story to life.";

    let audioAi: GoogleGenAI;
    try {
      audioAi = getAudioGeminiClient();
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: sampleText,
            annotations: [
              {
                type: "speech_metadata",
                style: cleanStyle,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: cleanLanguage,
              voice: cleanVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Preview audio could not be generated." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      });
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/voiceover", async (req, res) => {
    const {
      mode = "single",
      text = "",
      voice = "Kore",
      language = "en-US",
      style = "",
      speakerA,
      speakerB,
      lines,
    } = req.body ?? {};

    const allowedVoices = new Set(["Kore", "Puck", "Charon", "Fenrir", "Zephyr"]);
    const allowedLanguages = new Set([
      "en-US",
      "en-GB",
      "en-IN",
      "hi-IN",
      "es-ES",
      "fr-FR",
      "de-DE",
      "ja-JP",
      "pt-BR",
    ]);
    const cleanVoice = allowedVoices.has(voice) ? voice : "Kore";
    const cleanLanguage = allowedLanguages.has(language) ? language : "en-US";
    const cleanStyle =
      typeof style === "string" && style.trim()
        ? style.trim().slice(0, 300)
        : "Clear, expressive studio voiceover";

    let audioAi: GoogleGenAI;
    try {
      audioAi = getAudioGeminiClient();
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }

    try {
      if (mode === "dialogue") {
        const cleanSpeakerAName =
          typeof speakerA?.name === "string" && speakerA.name.trim()
            ? speakerA.name.trim().slice(0, 40)
            : "Alex";
        const cleanSpeakerAVoice = allowedVoices.has(speakerA?.voice)
          ? speakerA.voice
          : "Puck";
        const cleanSpeakerAStyle =
          typeof speakerA?.style === "string" && speakerA.style.trim()
            ? speakerA.style.trim().slice(0, 160)
            : "Enthusiastic, bright host";

        const cleanSpeakerBName =
          typeof speakerB?.name === "string" && speakerB.name.trim()
            ? speakerB.name.trim().slice(0, 40)
            : "Sam";
        const cleanSpeakerBVoice = allowedVoices.has(speakerB?.voice)
          ? speakerB.voice
          : "Kore";
        const cleanSpeakerBStyle =
          typeof speakerB?.style === "string" && speakerB.style.trim()
            ? speakerB.style.trim().slice(0, 160)
            : "Curious, articulate co-host";

        const safeLines = Array.isArray(lines)
          ? lines
              .filter(
                (item): item is { speaker: "A" | "B"; text: string } =>
                  Boolean(item) &&
                  typeof item.text === "string" &&
                  Boolean(item.text.trim())
              )
              .slice(0, 20)
          : [];

        if (safeLines.length === 0) {
          res.status(400).json({ error: "Please add at least one dialogue line." });
          return;
        }

        const inputBlocks = safeLines.map((line) => {
          const isA = line.speaker !== "B";
          const speakerName = isA ? cleanSpeakerAName : cleanSpeakerBName;
          const speakerStyle = isA ? cleanSpeakerAStyle : cleanSpeakerBStyle;
          return {
            type: "text" as const,
            text: `${speakerName}: ${line.text.trim().slice(0, 600)}`,
            annotations: [
              {
                type: "speech_metadata" as const,
                speaker: speakerName,
                style: speakerStyle,
              },
            ],
          };
        });

        const interaction = await audioAi.interactions.create({
          model: "gemini-3.8-flash-tts",
          input: inputBlocks,
          response_format: { type: "audio" },
          generation_config: {
            speech_config: {
              speakers: [
                { speaker: cleanSpeakerAName, voice: cleanSpeakerAVoice },
                { speaker: cleanSpeakerBName, voice: cleanSpeakerBVoice },
              ],
            },
          },
          store: false,
        });

        const audio = interaction.output_audio;
        if (!audio?.data) {
          res.status(502).json({ error: "Dialogue audio could not be synthesized." });
          return;
        }

        res.json({
          audioBase64: audio.data,
          mimeType: audio.mime_type || "audio/wav",
        });
        return;
      }

      if (typeof text !== "string" || !text.trim()) {
        res.status(400).json({ error: "Please enter a script for your voiceover." });
        return;
      }

      const cleanText = text.trim().slice(0, 4000);
      const selectedModel =
        mode === "design" ? "gemini-3.8-flash-tts" : "gemini-3.8-flash-lite-tts";

      const interaction = await audioAi.interactions.create({
        model: selectedModel,
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style: cleanStyle,
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: cleanLanguage,
              voice: cleanVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "Voiceover audio could not be synthesized." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      });
    } catch (err) {
      const formatted = formatUpstreamError(err);
      res.status(formatted.status).json({ error: formatted.message });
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
    console.log(`AI HUB server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

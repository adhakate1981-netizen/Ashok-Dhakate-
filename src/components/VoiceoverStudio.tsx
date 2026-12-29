import {
  ArrowRight,
  Copy,
  Check,
  Download,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  Volume2,
  Wand2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CREDITS_PER_GENERATION, useAuth } from "../contexts/AuthContext";
import {
  VOICE_LANGUAGES,
  VOICE_OPTIONS,
  VOICE_STYLE_PRESETS,
  type VoiceoverToolPreset,
} from "../data/presets";
import type {
  DialogueLine,
  VoiceLanguage,
  VoiceName,
  VoiceoverMode,
} from "../types/content";

interface VoiceoverStudioProps {
  onOpenAuth: () => void;
  selectedPreset?: VoiceoverToolPreset | null;
}

const DEFAULT_DIALOGUE_LINES: DialogueLine[] = [
  {
    id: "line-1",
    speaker: "A",
    text: "Welcome back! <breath> Today we are testing a brand-new creator workflow.",
  },
  {
    id: "line-2",
    speaker: "B",
    text: "|yeah| And honestly, the pacing feels like a real studio recording. <laugh>",
  },
  {
    id: "line-3",
    speaker: "A",
    text: "Let's hear how it sounds when you export straight to WAV!",
  },
];

function formatAudioClock(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function VoiceoverStudio({
  onOpenAuth,
  selectedPreset,
}: VoiceoverStudioProps) {
  const { user, profile, consumeCredits } = useAuth();

  const [mode, setMode] = useState<VoiceoverMode>("single");
  const [voice, setVoice] = useState<VoiceName>("Kore");
  const [language, setLanguage] = useState<VoiceLanguage>("en-US");
  const [stylePreset, setStylePreset] = useState<string>(
    VOICE_STYLE_PRESETS[0].style
  );
  const [customStyle, setCustomStyle] = useState<string>(
    "Energetic animated cartoon host with playful comic timing"
  );
  const [scriptText, setScriptText] = useState<string>("");

  const [speakerAName, setSpeakerAName] = useState<string>("Alex");
  const [speakerAVoice, setSpeakerAVoice] = useState<VoiceName>("Puck");
  const [speakerAStyle, setSpeakerAStyle] = useState<string>(
    "Enthusiastic, bright podcast host"
  );
  const [speakerBName, setSpeakerBName] = useState<string>("Sam");
  const [speakerBVoice, setSpeakerBVoice] = useState<VoiceName>("Kore");
  const [speakerBStyle, setSpeakerBStyle] = useState<string>(
    "Curious, articulate co-host"
  );
  const [dialogueLines, setDialogueLines] = useState<DialogueLine[]>(
    DEFAULT_DIALOGUE_LINES
  );

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string>("audio/wav");
  const [generatedTitle, setGeneratedTitle] = useState<string>("Voiceover Output");
  const [generatedTranscript, setGeneratedTranscript] = useState<string>("");

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [copiedTranscript, setCopiedTranscript] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!selectedPreset) return;
    setMode(selectedPreset.mode);
    setVoice(selectedPreset.voice);
    setLanguage(selectedPreset.language);
    if (selectedPreset.mode === "design") {
      setCustomStyle(selectedPreset.style);
    } else if (selectedPreset.mode === "single") {
      setStylePreset(selectedPreset.style);
    }
    if (selectedPreset.sampleText) {
      setScriptText(selectedPreset.sampleText);
    }
    setValidationError(null);
    setErrorMessage(null);
  }, [selectedPreset]);

  const audioUrl = useMemo(() => {
    if (!audioBase64) return null;
    return `data:${audioMimeType};base64,${audioBase64}`;
  }, [audioBase64, audioMimeType]);

  const activeStyle = mode === "design" ? customStyle : stylePreset;

  const handleInsertCue = (cue: string) => {
    setScriptText((prev) => {
      const spacer = prev && !prev.endsWith(" ") ? " " : "";
      return `${prev}${spacer}${cue} `.slice(0, 4000);
    });
  };

  const handlePreviewVoice = async () => {
    if (isPreviewing || isGenerating) return;
    setErrorMessage(null);
    setIsPreviewing(true);
    try {
      const res = await fetch("/api/voice-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voice,
          language,
          style: activeStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not preview voice.");
      }
      if (data.audioBase64) {
        const src = `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
        if (previewAudioRef.current) {
          previewAudioRef.current.pause();
        }
        const player = new Audio(src);
        previewAudioRef.current = player;
        await player.play();
      }
    } catch (err) {
      setErrorMessage(
        (err as Error).message || "Unable to play voice preview right now."
      );
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleGenerateVoiceover = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "dialogue") {
      const nonEmpty = dialogueLines.filter((l) => l.text.trim());
      if (nonEmpty.length === 0) {
        setValidationError("Please enter at least one dialogue line.");
        return;
      }
    } else if (!scriptText.trim()) {
      setValidationError("Please enter a script to convert into speech.");
      return;
    }

    if (!user) {
      onOpenAuth();
      return;
    }

    if (!profile || profile.creditsRemaining < CREDITS_PER_GENERATION) {
      setErrorMessage(
        `You need ${CREDITS_PER_GENERATION} credits to generate a voiceover.`
      );
      return;
    }

    setValidationError(null);
    setErrorMessage(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setIsGenerating(true);

    try {
      const deducted = await consumeCredits();
      if (!deducted) {
        setErrorMessage(
          `Insufficient credits (requires ${CREDITS_PER_GENERATION} credits).`
        );
        setIsGenerating(false);
        return;
      }

      const payload =
        mode === "dialogue"
          ? {
              mode: "dialogue",
              speakerA: {
                name: speakerAName.trim() || "Alex",
                voice: speakerAVoice,
                style: speakerAStyle.trim(),
              },
              speakerB: {
                name: speakerBName.trim() || "Sam",
                voice: speakerBVoice,
                style: speakerBStyle.trim(),
              },
              lines: dialogueLines
                .filter((l) => l.text.trim())
                .map((l) => ({ speaker: l.speaker, text: l.text.trim() })),
            }
          : {
              mode,
              text: scriptText.trim(),
              voice,
              language,
              style: activeStyle.trim(),
            };

      const res = await fetch("/api/voiceover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not synthesize voiceover.");
      }

      setAudioBase64(data.audioBase64);
      setAudioMimeType(data.mimeType || "audio/wav");

      if (mode === "dialogue") {
        setGeneratedTitle(
          `Podcast Dialogue (${speakerAName || "Alex"} & ${speakerBName || "Sam"})`
        );
        setGeneratedTranscript(
          dialogueLines
            .filter((l) => l.text.trim())
            .map(
              (l) =>
                `${l.speaker === "A" ? speakerAName || "Alex" : speakerBName || "Sam"}: ${l.text.trim()}`
            )
            .join("\n")
        );
      } else {
        setGeneratedTitle(
          mode === "design"
            ? `Custom Voice Design · ${voice}`
            : `Voiceover · ${voice} (${language})`
        );
        setGeneratedTranscript(scriptText.trim());
      }
    } catch (err) {
      setErrorMessage(
        (err as Error).message || "Unable to synthesize voiceover right now."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !audioUrl) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      el.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleRestart = () => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    if (isPlaying) {
      el.play().catch(() => {});
    }
  };

  const handleDownloadWav = () => {
    if (!audioBase64) return;
    const raw = atob(audioBase64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: audioMimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ai-hub-voiceover-${Date.now()}.wav`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyTranscript = async () => {
    if (!generatedTranscript.trim()) return;
    await navigator.clipboard.writeText(generatedTranscript);
    setCopiedTranscript(true);
    setTimeout(() => setCopiedTranscript(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
      <form
        onSubmit={handleGenerateVoiceover}
        className="lg:col-span-5 flex h-full flex-col justify-between rounded-xl border border-[#E4E4EC] bg-white p-6"
      >
        <div className="space-y-5">
          <div className="border-b border-[#E4E4EC] pb-4">
            <h2 className="font-display text-lg font-semibold text-[#111827]">
              AI Voiceover Studio
            </h2>
            <p className="mt-1 text-sm text-[#52526B]">
              Create single narrations, dual-speaker podcasts, or custom voice personas in WAV audio.
            </p>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-[#111827]">
              Voiceover Tool
            </span>
            <div
              role="radiogroup"
              aria-label="Voiceover Mode"
              className="grid grid-cols-3 gap-1 rounded-lg border border-[#E4E4EC] bg-[#F4F4F8] p-1"
            >
              <button
                type="button"
                role="radio"
                aria-checked={mode === "single"}
                onClick={() => setMode("single")}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  mode === "single"
                    ? "bg-white text-[#6D28D9] shadow-xs"
                    : "text-[#52526B] hover:text-[#111827]"
                }`}
              >
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Single Voice</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === "dialogue"}
                onClick={() => setMode("dialogue")}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  mode === "dialogue"
                    ? "bg-white text-[#6D28D9] shadow-xs"
                    : "text-[#52526B] hover:text-[#111827]"
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dual Podcast</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === "design"}
                onClick={() => setMode("design")}
                className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  mode === "design"
                    ? "bg-white text-[#6D28D9] shadow-xs"
                    : "text-[#52526B] hover:text-[#111827]"
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Voice Design</span>
              </button>
            </div>
          </div>

          {mode === "dialogue" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-3 space-y-2">
                  <span className="block text-xs font-semibold text-[#111827]">
                    Speaker A
                  </span>
                  <input
                    type="text"
                    value={speakerAName}
                    onChange={(e) => setSpeakerAName(e.target.value)}
                    maxLength={40}
                    placeholder="Alex"
                    aria-label="Speaker A Name"
                    className="min-h-9 w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  />
                  <select
                    aria-label="Speaker A Voice"
                    value={speakerAVoice}
                    onChange={(e) => setSpeakerAVoice(e.target.value as VoiceName)}
                    className="min-h-9 w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={speakerAStyle}
                    onChange={(e) => setSpeakerAStyle(e.target.value)}
                    maxLength={120}
                    placeholder="Voice style..."
                    aria-label="Speaker A Style"
                    className="min-h-9 w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>

                <div className="rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-3 space-y-2">
                  <span className="block text-xs font-semibold text-[#111827]">
                    Speaker B
                  </span>
                  <input
                    type="text"
                    value={speakerBName}
                    onChange={(e) => setSpeakerBName(e.target.value)}
                    maxLength={40}
                    placeholder="Sam"
                    aria-label="Speaker B Name"
                    className="min-h-9 w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  />
                  <select
                    aria-label="Speaker B Voice"
                    value={speakerBVoice}
                    onChange={(e) => setSpeakerBVoice(e.target.value as VoiceName)}
                    className="min-h-9 w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={speakerBStyle}
                    onChange={(e) => setSpeakerBStyle(e.target.value)}
                    maxLength={120}
                    placeholder="Voice style..."
                    aria-label="Speaker B Style"
                    className="min-h-9 w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#111827]">
                    Dialogue Turns
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDialogueLines((prev) => [
                        ...prev,
                        {
                          id: `line-${Date.now()}`,
                          speaker:
                            prev[prev.length - 1]?.speaker === "A" ? "B" : "A",
                          text: "",
                        },
                      ])
                    }
                    disabled={dialogueLines.length >= 20}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] hover:underline disabled:opacity-45 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Turn</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {dialogueLines.map((line, index) => (
                    <div key={line.id} className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDialogueLines((prev) =>
                            prev.map((item) =>
                              item.id === line.id
                                ? {
                                    ...item,
                                    speaker: item.speaker === "A" ? "B" : "A",
                                  }
                                : item
                            )
                          )
                        }
                        className="min-h-9 min-w-16 rounded-md border border-[#E4E4EC] bg-[#FAFAFC] px-2 py-1.5 text-xs font-semibold text-[#6D28D9] whitespace-nowrap shrink-0 hover:bg-[#F3EEFF] cursor-pointer"
                        title="Click to switch speaker"
                      >
                        {line.speaker === "A"
                          ? speakerAName || "Alex"
                          : speakerBName || "Sam"}
                      </button>
                      <input
                        type="text"
                        value={line.text}
                        maxLength={600}
                        placeholder={`Line ${index + 1}... (supports |yeah|, <laugh>, <breath>)`}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDialogueLines((prev) =>
                            prev.map((item) =>
                              item.id === line.id ? { ...item, text: val } : item
                            )
                          );
                          if (validationError && val.trim()) {
                            setValidationError(null);
                          }
                        }}
                        className="min-h-9 flex-1 rounded-md border border-[#E4E4EC] bg-[#FAFAFC] px-3 py-1.5 text-xs text-[#111827] focus:border-[#6D28D9] focus:bg-white focus:outline-none"
                      />
                      {dialogueLines.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Remove line ${index + 1}`}
                          onClick={() =>
                            setDialogueLines((prev) =>
                              prev.filter((item) => item.id !== line.id)
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E4E4EC] text-[#52526B] hover:bg-[#FEF2F2] hover:text-[#DC2626] shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-[#52526B]">
                  Tip: Use <span className="font-mono">|yeah|</span>,{" "}
                  <span className="font-mono">|mhm|</span>,{" "}
                  <span className="font-mono">&lt;laugh&gt;</span>,{" "}
                  <span className="font-mono">&lt;breath&gt;</span> for natural expression.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="vo-voice"
                      className="text-sm font-medium text-[#111827]"
                    >
                      Speaker Voice
                    </label>
                    <button
                      type="button"
                      onClick={handlePreviewVoice}
                      disabled={isPreviewing || isGenerating}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isPreviewing ? "Playing..." : "Preview"}</span>
                    </button>
                  </div>
                  <select
                    id="vo-voice"
                    value={voice}
                    onChange={(e) => setVoice(e.target.value as VoiceName)}
                    className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label} · {v.vibe}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="vo-language"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Language
                  </label>
                  <select
                    id="vo-language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as VoiceLanguage)}
                    className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  >
                    {VOICE_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {mode === "single" ? (
                <div>
                  <label
                    htmlFor="vo-style"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Delivery Style
                  </label>
                  <select
                    id="vo-style"
                    value={stylePreset}
                    onChange={(e) => setStylePreset(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  >
                    {VOICE_STYLE_PRESETS.map((preset) => (
                      <option key={preset.label} value={preset.style}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="vo-custom-design"
                    className="mb-1.5 block text-sm font-medium text-[#111827]"
                  >
                    Custom Voice Persona Prompt
                  </label>
                  <input
                    id="vo-custom-design"
                    type="text"
                    value={customStyle}
                    onChange={(e) => setCustomStyle(e.target.value)}
                    maxLength={300}
                    placeholder="e.g., Gravelly midnight radio host with dramatic pauses..."
                    className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#8E8EA0] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  />
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="vo-script"
                    className="text-sm font-medium text-[#111827]"
                  >
                    Voiceover Script
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setScriptText(
                        mode === "design"
                          ? "<breath> Hold onto your hats, folks! <laugh> Today we uncover a secret hidden under the ocean floor."
                          : "In a city that never sleeps, one quiet rooftop garden holds the fastest escape from the noise."
                      )
                    }
                    className="text-xs font-medium text-[#6D28D9] hover:underline cursor-pointer"
                  >
                    Try sample
                  </button>
                </div>

                {mode === "design" && (
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    {["<breath>", "<laugh>", "<gasp>"].map((cue) => (
                      <button
                        key={cue}
                        type="button"
                        onClick={() => handleInsertCue(cue)}
                        className="rounded-md border border-[#E4E4EC] bg-[#FAFAFC] px-2.5 py-1 font-mono text-xs text-[#52526B] hover:border-[#6D28D9] hover:text-[#6D28D9] cursor-pointer"
                      >
                        + {cue}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  id="vo-script"
                  value={scriptText}
                  onChange={(e) => {
                    setScriptText(e.target.value);
                    if (validationError && e.target.value.trim()) {
                      setValidationError(null);
                    }
                  }}
                  rows={5}
                  maxLength={4000}
                  placeholder="Write or paste the narration you want AI HUB to speak..."
                  className="w-full resize-y rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#8E8EA0] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                />
              </div>
            </>
          )}

          {validationError && (
            <p role="alert" className="text-xs font-medium text-[#DC2626]">
              {validationError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isGenerating}
          className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#6D28D9] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Synthesizing Voiceover...</span>
            </>
          ) : (
            <>
              <span>
                {user
                  ? `Generate Voiceover (${CREDITS_PER_GENERATION} credits)`
                  : "Sign In to Generate Voiceover"}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="lg:col-span-7 flex h-full flex-col rounded-xl border border-[#E4E4EC] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4EC] pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111827]">
              {audioUrl ? generatedTitle : "Audio Studio Output"}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#52526B]">
              <span>
                {mode === "dialogue"
                  ? "Dual-Speaker Dialogue"
                  : mode === "design"
                    ? "Custom Voice Design"
                    : "Single Speaker TTS"}
              </span>
              <span aria-hidden="true">·</span>
              <span>WAV 24kHz</span>
              {mode !== "dialogue" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{voice}</span>
                  <span aria-hidden="true">·</span>
                  <span>{language}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {audioUrl && (
          <audio
            ref={audioRef}
            src={audioUrl}
            onLoadedMetadata={() => {
              if (audioRef.current) {
                setDuration(
                  Number.isFinite(audioRef.current.duration)
                    ? audioRef.current.duration
                    : 0
                );
              }
            }}
            onTimeUpdate={() => {
              if (audioRef.current) {
                setCurrentTime(audioRef.current.currentTime);
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentTime(0);
            }}
          />
        )}

        <div className="my-5 flex flex-1 flex-col justify-center rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-5 min-h-72">
          {errorMessage ? (
            <div role="alert" className="mx-auto max-w-md text-center">
              <p className="text-sm font-semibold text-[#DC2626]">
                Voiceover synthesis encountered an issue
              </p>
              <p className="mt-1 text-sm text-[#52526B]">{errorMessage}</p>
            </div>
          ) : audioUrl ? (
            <div className="space-y-5">
              <div className="rounded-lg border border-[#E4E4EC] bg-white p-5">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="text-xs font-medium text-[#52526B]">
                    Studio Audio Track
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#52526B]">
                    {formatAudioClock(currentTime)} / {formatAudioClock(duration)}
                  </span>
                </div>

                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, duration)}
                  step={0.05}
                  value={Math.min(currentTime, duration)}
                  aria-label="Audio playback position"
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    setCurrentTime(t);
                    if (audioRef.current) {
                      audioRef.current.currentTime = t;
                    }
                  }}
                  className="w-full accent-[#6D28D9] cursor-pointer"
                />
              </div>

              {generatedTranscript && (
                <div className="rounded-lg border border-[#E4E4EC] bg-white p-4">
                  <p className="mb-1.5 text-xs font-medium text-[#52526B]">
                    Transcript
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#111827] max-h-48 overflow-y-auto">
                    {generatedTranscript}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4EC] bg-white text-[#52526B]">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-[#111827]">
                Your generated voiceover audio will appear here
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#52526B]">
                Choose Single Voice, Dual Podcast, or Custom Voice Design on the left to synthesize studio-ready WAV audio.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!audioUrl}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-4 py-2 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              disabled={!audioUrl}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={handleCopyTranscript}
              disabled={!generatedTranscript}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {copiedTranscript ? (
                <>
                  <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
                  <span>Copy Script</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadWav}
            disabled={!audioBase64}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download WAV</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CREDITS_PER_GENERATION, useAuth } from "../contexts/AuthContext";
import {
  AUDIENCE_PRESETS,
  CONTENT_CATEGORIES,
  VOICE_LANGUAGES,
  VOICE_OPTIONS,
  VOICE_STYLE_PRESETS,
  WRITING_TONES,
} from "../data/presets";
import type {
  VideoAspectRatio,
  VideoDimension,
  VideoDurationPreset,
  VideoScene,
  VideoStoryboard,
  VoiceLanguage,
  VoiceName,
  WritingTone,
} from "../types/content";
import { drawStoryboardFrame } from "../utils/videoRenderer";

const DIMENSIONS: { value: VideoDimension; label: string; desc: string }[] = [
  { value: "1D", label: "1D", desc: "Linear waveform" },
  { value: "2D", label: "2D", desc: "Flat motion" },
  { value: "3D", label: "3D", desc: "Perspective space" },
  { value: "4D", label: "4D", desc: "Tesseract & time" },
];

const DURATION_PRESETS: { value: VideoDurationPreset; label: string; scenesLabel: string }[] = [
  { value: 10, label: "10s", scenesLabel: "10 seconds · 3 scenes" },
  { value: 20, label: "20s", scenesLabel: "20 seconds · 5 scenes" },
  { value: 30, label: "30s", scenesLabel: "30 seconds · 6 scenes" },
  { value: 60, label: "60s", scenesLabel: "1 minute · 8 scenes" },
  { value: 120, label: "2m", scenesLabel: "2 minutes · 10 scenes" },
  { value: 300, label: "5m", scenesLabel: "5 minutes · 12 scenes" },
  { value: 600, label: "10m", scenesLabel: "10 minutes · 16 scenes" },
];

function formatVideoTime(sec: number, useClockFormat: boolean): string {
  if (!useClockFormat) return `${sec.toFixed(1)}s`;
  const total = Math.max(0, Math.floor(sec));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

interface VideoStudioProps {
  onOpenAuth: () => void;
}

export function VideoStudio({ onOpenAuth }: VideoStudioProps) {
  const { user, profile, consumeCredits } = useAuth();
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>("16:9");
  const [dimension, setDimension] = useState<VideoDimension>("3D");
  const [categoryChoice, setCategoryChoice] = useState<string>("General");
  const [customCategory, setCustomCategory] = useState<string>("");
  const [tone, setTone] = useState<WritingTone>("Creative");
  const [targetDuration, setTargetDuration] = useState<VideoDurationPreset>(10);
  const [audienceChoice, setAudienceChoice] = useState<string>("General Readers");
  const [customAudience, setCustomAudience] = useState<string>("");
  const [includeVoice, setIncludeVoice] = useState<boolean>(true);
  const [voice, setVoice] = useState<VoiceName>("Kore");
  const [voiceLanguage, setVoiceLanguage] = useState<VoiceLanguage>("en-US");
  const [voiceStyle, setVoiceStyle] = useState<string>("auto");
  const [isPreviewingVoice, setIsPreviewingVoice] = useState<boolean>(false);
  const [prompt, setPrompt] = useState<string>("");

  const [storyboard, setStoryboard] = useState<VideoStoryboard | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      previewAudioRef.current?.pause();
    };
  }, []);

  const handlePreviewVoice = async () => {
    if (isPreviewingVoice) {
      previewAudioRef.current?.pause();
      setIsPreviewingVoice(false);
      return;
    }

    setIsPreviewingVoice(true);
    try {
      const stylePrompt =
        voiceStyle === "auto"
          ? `${tone.toLowerCase()}, engaging video narrator`
          : voiceStyle;
      const res = await fetch("/api/voice-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voice,
          language: voiceLanguage,
          style: stylePrompt,
        }),
      });
      if (!res.ok) {
        setIsPreviewingVoice(false);
        return;
      }
      const data = await res.json();
      if (!data?.audioBase64) {
        setIsPreviewingVoice(false);
        return;
      }
      previewAudioRef.current?.pause();
      const audio = new Audio(
        `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
      );
      previewAudioRef.current = audio;
      audio.onended = () => setIsPreviewingVoice(false);
      audio.onerror = () => setIsPreviewingVoice(false);
      await audio.play();
    } catch {
      setIsPreviewingVoice(false);
    }
  };

  const effectiveAudience =
    audienceChoice === "Custom"
      ? customAudience.trim() || "General Readers"
      : audienceChoice;

  const effectiveCategory =
    categoryChoice === "Custom"
      ? customCategory.trim() || "General"
      : categoryChoice;

  const totalDurationSec = useMemo(() => {
    if (!storyboard) return 0;
    return storyboard.scenes.reduce((acc, s) => acc + s.durationSec, 0);
  }, [storyboard]);

  const canvasDims = useMemo(() => {
    return aspectRatio === "9:16"
      ? { width: 720, height: 1280 }
      : { width: 1280, height: 720 };
  }, [aspectRatio]);

  const audioUrl = useMemo(() => {
    if (!storyboard?.audioBase64) return null;
    return `data:${storyboard.audioMimeType || "audio/wav"};base64,${storyboard.audioBase64}`;
  }, [storyboard]);

  const activeSceneIndex = useMemo(() => {
    if (!storyboard) return 0;
    let accum = 0;
    for (let i = 0; i < storyboard.scenes.length; i++) {
      accum += storyboard.scenes[i].durationSec;
      if (elapsedSec <= accum || i === storyboard.scenes.length - 1) {
        return i;
      }
    }
    return 0;
  }, [storyboard, elapsedSec]);

  // Render current frame whenever storyboard or elapsedSec changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !storyboard) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawStoryboardFrame(
      ctx,
      canvas.width,
      canvas.height,
      storyboard,
      elapsedSec,
      totalDurationSec
    );
  }, [storyboard, elapsedSec, totalDurationSec, canvasDims]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying || !storyboard || isExporting) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }

    lastFrameTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;

      setElapsedSec((prev) => {
        const next = prev + dt;
        if (next >= totalDurationSec) {
          setIsPlaying(false);
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          return 0;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, storyboard, totalDurationSec, isExporting]);

  const togglePlay = () => {
    if (!storyboard || isExporting) return;
    if (isPlaying) {
      setIsPlaying(false);
      audioRef.current?.pause();
    } else {
      if (elapsedSec >= totalDurationSec) {
        setElapsedSec(0);
        if (audioRef.current) audioRef.current.currentTime = 0;
      }
      if (audioRef.current && audioUrl) {
        audioRef.current.currentTime = elapsedSec;
        audioRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
    }
  };

  const handleRestart = () => {
    if (!storyboard || isExporting) return;
    setElapsedSec(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      if (isPlaying) {
        audioRef.current.play().catch(() => {});
      }
    }
  };

  const jumpToScene = (index: number) => {
    if (!storyboard || isExporting) return;
    let start = 0;
    for (let i = 0; i < index; i++) {
      start += storyboard.scenes[i].durationSec;
    }
    setElapsedSec(start);
    if (audioRef.current && audioUrl) {
      audioRef.current.currentTime = Math.min(start, audioRef.current.duration || start);
    }
  };

  const handleGenerateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) {
      setValidationError("Please enter a topic for your video.");
      return;
    }

    if (!user) {
      onOpenAuth();
      return;
    }

    if (!profile || profile.creditsRemaining < CREDITS_PER_GENERATION) {
      setErrorMessage(
        `You need ${CREDITS_PER_GENERATION} credits to generate a video.`
      );
      return;
    }

    setValidationError(null);
    setErrorMessage(null);
    setIsPlaying(false);
    setElapsedSec(0);
    setIsGenerating(true);
    setStatusMessage("Checking credits & directing scenes...");

    try {
      const deducted = await consumeCredits();
      if (!deducted) {
        setErrorMessage(
          `Insufficient credits for video generation (requires ${CREDITS_PER_GENERATION} credits).`
        );
        setIsGenerating(false);
        setStatusMessage(null);
        return;
      }

      setStatusMessage("Directing scenes and visual pacing...");
      const sbRes = await fetch("/api/video-storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tone,
          category: effectiveCategory,
          targetDuration,
          audience: effectiveAudience,
          dimension,
          prompt: prompt.trim(),
        }),
      });
      const sbData = await sbRes.json();
      if (!sbRes.ok) {
        throw new Error(sbData.error || "Could not create video storyboard.");
      }

      let scenes: VideoScene[] = sbData.scenes;

      // Render video storyboard immediately so preview appears with minimal latency
      setStoryboard({
        title: sbData.title,
        aspectRatio,
        dimension,
        scenes,
        audioBase64: null,
        audioMimeType: null,
      });
      setElapsedSec(0);

      if (includeVoice) {
        setStatusMessage("Adding AI voiceover...");
        const fullNarration = scenes.map((s) => s.narration).join(" ");
        try {
          const voiceRes = await fetch("/api/video-voice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              narration: fullNarration,
              voice,
              tone,
              language: voiceLanguage,
              style: voiceStyle === "auto" ? "" : voiceStyle,
            }),
            signal: AbortSignal.timeout(targetDuration >= 60 ? 25000 : 12000),
          });
          if (voiceRes.ok) {
            const voiceData = await voiceRes.json();
            const audioBase64: string | null = voiceData.audioBase64 ?? null;
            const audioMimeType: string | null = voiceData.mimeType ?? "audio/wav";

            if (audioBase64) {
              const probeUrl = `data:${audioMimeType};base64,${audioBase64}`;
              const audioDuration = await new Promise<number>((resolve) => {
                const tempAudio = new Audio(probeUrl);
                tempAudio.onloadedmetadata = () => {
                  resolve(Number.isFinite(tempAudio.duration) ? tempAudio.duration : 0);
                };
                tempAudio.onerror = () => resolve(0);
              });

              const currentTotal = scenes.reduce((acc, s) => acc + s.durationSec, 0);
              if (
                audioDuration > 2 &&
                (targetDuration <= 60 || audioDuration > currentTotal)
              ) {
                const scale = audioDuration / Math.max(1, currentTotal);
                scenes = scenes.map((s) => ({
                  ...s,
                  durationSec: Math.max(2.5, Number((s.durationSec * scale).toFixed(2))),
                }));
              }
            }

            setStoryboard({
              title: sbData.title,
              aspectRatio,
              dimension,
              scenes,
              audioBase64,
              audioMimeType,
            });
          }
        } catch {
          // Graceful fallback to silent motion video if voiceover fails
        }
      }
    } catch (err) {
      setErrorMessage(
        (err as Error).message || "Unable to generate video right now."
      );
    } finally {
      setIsGenerating(false);
      setStatusMessage(null);
    }
  };

  const handleExportVideo = useCallback(async () => {
    if (!storyboard || !canvasRef.current || isExporting) return;

    if (typeof MediaRecorder === "undefined") {
      setErrorMessage("Your browser does not support WebM video export.");
      return;
    }

    setIsPlaying(false);
    audioRef.current?.pause();
    setIsExporting(true);
    setExportProgress(0);
    setErrorMessage(null);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setIsExporting(false);
      return;
    }

    const canvasStream = canvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    let audioCtx: AudioContext | null = null;
    let sourceNode: AudioBufferSourceNode | null = null;

    try {
      if (storyboard.audioBase64) {
        audioCtx = new AudioContext();
        const rawBytes = Uint8Array.from(atob(storyboard.audioBase64), (c) =>
          c.charCodeAt(0)
        );
        const decoded = await audioCtx.decodeAudioData(rawBytes.buffer);
        const dest = audioCtx.createMediaStreamDestination();
        sourceNode = audioCtx.createBufferSource();
        sourceNode.buffer = decoded;
        sourceNode.connect(dest);
        const audioTrack = dest.stream.getAudioTracks()[0];
        if (audioTrack) {
          tracks.push(audioTrack);
        }
      }

      const combinedStream = new MediaStream(tracks);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
          ? "video/webm;codecs=vp8,opus"
          : "video/webm";

      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 3_500_000,
      });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: "video/webm" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          const slug = storyboard.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "");
          link.href = url;
          link.download = `${slug || "ai-hub-video"}.webm`;
          link.click();
          URL.revokeObjectURL(url);
          resolve();
        };
      });

      recorder.start(100);
      sourceNode?.start(0);

      const startTime = performance.now();
      const totalMs = totalDurationSec * 1000;

      await new Promise<void>((resolveRender) => {
        const renderStep = (now: number) => {
          const elapsedMs = now - startTime;
          const tSec = Math.min(totalDurationSec, elapsedMs / 1000);
          drawStoryboardFrame(
            ctx,
            canvas.width,
            canvas.height,
            storyboard,
            tSec,
            totalDurationSec
          );
          setElapsedSec(tSec);
          setExportProgress(Math.min(99, Math.round((elapsedMs / totalMs) * 100)));

          if (elapsedMs < totalMs) {
            requestAnimationFrame(renderStep);
          } else {
            resolveRender();
          }
        };
        requestAnimationFrame(renderStep);
      });

      recorder.stop();
      await donePromise;
      setExportProgress(100);
    } catch {
      setErrorMessage("Video export failed in this browser. Try Chrome or Edge for WebM export.");
    } finally {
      try {
        sourceNode?.stop();
        await audioCtx?.close();
      } catch {
        // Ignore cleanup errors
      }
      setIsExporting(false);
    }
  }, [storyboard, totalDurationSec, isExporting]);

  const handleCopyScript = async () => {
    if (!storyboard) return;
    const text = storyboard.scenes
      .map(
        (s, idx) =>
          `Scene ${idx + 1}: ${s.headline}\nOn-Screen: ${s.caption}\nVoiceover: ${s.narration}`
      )
      .join("\n\n");
    await navigator.clipboard.writeText(text);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
      <form
        onSubmit={handleGenerateVideo}
        className="lg:col-span-5 flex h-full flex-col justify-between rounded-xl border border-[#E4E4EC] bg-white p-6"
      >
        <div className="space-y-5">
          <div className="border-b border-[#E4E4EC] pb-4">
            <h2 className="font-display text-lg font-semibold text-[#111827]">
              AI Video Studio
            </h2>
            <p className="mt-1 text-sm text-[#52526B]">
              Create multi-scene motion videos with free AI scripting and voiceover, ready to download as WebM.
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[#111827]">
                Dimension Style
              </span>
              <span className="text-xs text-[#52526B]">
                {DIMENSIONS.find((d) => d.value === dimension)?.desc}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Video Dimension"
              className="grid grid-cols-4 gap-1 rounded-lg border border-[#E4E4EC] bg-[#F4F4F8] p-1"
            >
              {DIMENSIONS.map((dim) => {
                const selected = dimension === dim.value;
                return (
                  <button
                    key={dim.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setDimension(dim.value);
                      if (storyboard) {
                        setStoryboard({ ...storyboard, dimension: dim.value });
                      }
                    }}
                    className={`min-h-10 rounded-md px-2 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                      selected
                        ? "bg-white text-[#6D28D9] shadow-xs"
                        : "text-[#52526B] hover:text-[#111827]"
                    }`}
                  >
                    {dim.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-[#111827]">
              Aspect Ratio
            </span>
            <div
              role="radiogroup"
              aria-label="Video Aspect Ratio"
              className="grid grid-cols-2 gap-1 rounded-lg border border-[#E4E4EC] bg-[#F4F4F8] p-1"
            >
              {(["16:9", "9:16"] as VideoAspectRatio[]).map((ratio) => {
                const selected = aspectRatio === ratio;
                return (
                  <button
                    key={ratio}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setAspectRatio(ratio);
                      if (storyboard) {
                        setStoryboard({ ...storyboard, aspectRatio: ratio });
                      }
                    }}
                    className={`min-h-10 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                      selected
                        ? "bg-white text-[#111827] shadow-xs"
                        : "text-[#52526B] hover:text-[#111827]"
                    }`}
                  >
                    {ratio === "16:9" ? "16:9 Landscape" : "9:16 Reels / Shorts"}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="video-category"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Category / Style
            </label>
            <select
              id="video-category"
              value={categoryChoice}
              onChange={(e) => setCategoryChoice(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
            >
              {CONTENT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="Custom">Custom Category...</option>
            </select>

            {categoryChoice === "Custom" && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="e.g., Anime, True Crime, Sci-Fi..."
                maxLength={80}
                aria-label="Custom Video Category"
                className="mt-2.5 min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#8E8EA0] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="video-tone"
                className="mb-1.5 block text-sm font-medium text-[#111827]"
              >
                Video Tone
              </label>
              <select
                id="video-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as WritingTone)}
                className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
              >
                {WRITING_TONES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="video-audience"
                className="mb-1.5 block text-sm font-medium text-[#111827]"
              >
                Target Audience
              </label>
              <select
                id="video-audience"
                value={audienceChoice}
                onChange={(e) => setAudienceChoice(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
              >
                {AUDIENCE_PRESETS.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset}
                  </option>
                ))}
                <option value="Custom">Custom Audience...</option>
              </select>
            </div>
          </div>

          {audienceChoice === "Custom" && (
            <input
              type="text"
              value={customAudience}
              onChange={(e) => setCustomAudience(e.target.value)}
              placeholder="e.g., Fitness beginners, indie founders..."
              maxLength={120}
              aria-label="Custom Video Target Audience"
              className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#8E8EA0] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
            />
          )}

          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-[#111827]">
                Video Duration
              </span>
              <span className="font-mono text-xs tabular-nums text-[#52526B]">
                {DURATION_PRESETS.find((d) => d.value === targetDuration)?.scenesLabel}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="Video Duration"
              className="flex flex-nowrap items-center gap-1 overflow-x-auto rounded-lg border border-[#E4E4EC] bg-[#F4F4F8] p-1"
            >
              {DURATION_PRESETS.map((option) => {
                const selected = targetDuration === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setTargetDuration(option.value)}
                    className={`min-h-10 min-w-[44px] flex-1 rounded-md px-2 py-2 font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                      selected
                        ? "bg-white text-[#6D28D9] shadow-xs"
                        : "text-[#52526B] hover:text-[#111827]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIncludeVoice((v) => !v)}
                className="flex items-center gap-2 text-sm font-medium text-[#111827] cursor-pointer"
              >
                {includeVoice ? (
                  <Volume2 className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
                )}
                <span>AI Voiceover ({includeVoice ? "On" : "Off"})</span>
              </button>

              {includeVoice && (
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Voiceover Speaker"
                    value={voice}
                    onChange={(e) => setVoice(e.target.value as VoiceName)}
                    className="rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handlePreviewVoice}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#6D28D9] whitespace-nowrap transition-colors hover:bg-[#F3EEFF] cursor-pointer"
                  >
                    {isPreviewingVoice ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <Play className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>{isPreviewingVoice ? "Stop" : "Preview"}</span>
                  </button>
                </div>
              )}
            </div>

            {includeVoice && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#E4E4EC] pt-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="video-voice-language"
                    className="mb-1 block text-xs font-medium text-[#52526B]"
                  >
                    Voice Language
                  </label>
                  <select
                    id="video-voice-language"
                    value={voiceLanguage}
                    onChange={(e) => setVoiceLanguage(e.target.value as VoiceLanguage)}
                    className="w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  >
                    {VOICE_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="video-voice-style"
                    className="mb-1 block text-xs font-medium text-[#52526B]"
                  >
                    Delivery Style
                  </label>
                  <select
                    id="video-voice-style"
                    value={voiceStyle}
                    onChange={(e) => setVoiceStyle(e.target.value)}
                    className="w-full rounded-md border border-[#E4E4EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827] focus:border-[#6D28D9] focus:outline-none"
                  >
                    <option value="auto">Auto (Match Tone)</option>
                    {VOICE_STYLE_PRESETS.map((preset) => (
                      <option key={preset.label} value={preset.style}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <label
                htmlFor="video-topic"
                className="text-sm font-medium text-[#111827]"
              >
                Video Topic or Script Idea
              </label>
              <button
                type="button"
                onClick={() =>
                  setPrompt(
                    "5 morning habits that boost deep focus without drinking more coffee"
                  )
                }
                className="text-xs font-medium text-[#6D28D9] hover:underline cursor-pointer"
              >
                Try sample
              </button>
            </div>
            <textarea
              id="video-topic"
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (validationError && e.target.value.trim()) {
                  setValidationError(null);
                }
              }}
              rows={4}
              maxLength={3000}
              placeholder="Describe the video topic, product launch, or story you want to turn into scenes..."
              className="w-full resize-y rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#8E8EA0] focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
            />
            {validationError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {validationError}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isGenerating || isExporting}
          className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#6D28D9] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{statusMessage || "Generating Video..."}</span>
            </>
          ) : (
            <>
              <span>
                {user
                  ? `Generate Video (${CREDITS_PER_GENERATION} credits)`
                  : "Sign In to Generate Video"}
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
              {storyboard ? storyboard.title : "Video Preview"}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#52526B]">
              <span>{dimension}</span>
              {effectiveCategory !== "General" && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{effectiveCategory}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{aspectRatio}</span>
              <span aria-hidden="true">·</span>
              <span>{tone}</span>
              <span aria-hidden="true">·</span>
              <span>{effectiveAudience}</span>
              {storyboard && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatVideoTime(totalDurationSec, totalDurationSec >= 60)} total
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {audioUrl && <audio ref={audioRef} src={audioUrl} preload="auto" />}

        <div className="my-5 flex flex-1 flex-col items-center justify-center rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-4 min-h-72">
          {errorMessage ? (
            <div role="alert" className="max-w-md text-center">
              <p className="text-sm font-semibold text-[#DC2626]">
                Video generation encountered an issue
              </p>
              <p className="mt-1 text-sm text-[#52526B]">{errorMessage}</p>
            </div>
          ) : storyboard ? (
            <div className="flex w-full flex-col items-center gap-3">
              <div
                className={`overflow-hidden rounded-lg border border-[#E4E4EC] bg-[#171329] ${
                  aspectRatio === "9:16"
                    ? "w-full max-w-[260px] aspect-[9/16]"
                    : "w-full aspect-video"
                }`}
              >
                <canvas
                  ref={canvasRef}
                  width={canvasDims.width}
                  height={canvasDims.height}
                  className="h-full w-full object-contain"
                />
              </div>

              <input
                type="range"
                min={0}
                max={Math.max(0.1, totalDurationSec)}
                step={0.1}
                value={Math.min(elapsedSec, totalDurationSec)}
                disabled={isExporting}
                aria-label="Seek video timeline"
                onChange={(e) => {
                  const nextSec = Number(e.target.value);
                  setElapsedSec(nextSec);
                  if (audioRef.current && audioUrl) {
                    audioRef.current.currentTime = Math.min(
                      nextSec,
                      audioRef.current.duration || nextSec
                    );
                  }
                }}
                className="w-full accent-[#6D28D9] cursor-pointer"
              />

              <div className="flex w-full flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {storyboard.scenes.map((scene, idx) => (
                    <button
                      key={`${scene.headline}-${idx}`}
                      type="button"
                      onClick={() => jumpToScene(idx)}
                      className={`min-h-8 rounded-md px-2.5 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                        activeSceneIndex === idx
                          ? "bg-[#6D28D9] text-white"
                          : "border border-[#E4E4EC] bg-white text-[#52526B] hover:text-[#111827]"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-xs tabular-nums text-[#52526B] whitespace-nowrap shrink-0">
                  {formatVideoTime(elapsedSec, totalDurationSec >= 60)} /{" "}
                  {formatVideoTime(totalDurationSec, totalDurationSec >= 60)}
                </span>
              </div>

              <p className="w-full rounded-md border border-[#E4E4EC] bg-white px-3.5 py-2 text-xs leading-relaxed text-[#52526B]">
                <span className="font-medium text-[#111827]">Voiceover: </span>
                {storyboard.scenes[activeSceneIndex]?.narration}
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4EC] bg-white text-[#52526B]">
                <Film className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-medium text-[#111827]">
                Your generated motion video will appear here
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#52526B]">
                AI HUB builds animated scenes with synchronized voiceover completely free in your browser.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!storyboard || isExporting}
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
              disabled={!storyboard || isExporting}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={handleCopyScript}
              disabled={!storyboard}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {copiedScript ? (
                <>
                  <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                  <span>Copied Script</span>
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
            onClick={handleExportVideo}
            disabled={!storyboard || isExporting}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  Exporting {exportProgress}%
                </span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Video</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

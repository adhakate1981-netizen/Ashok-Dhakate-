import { FileText, Film, Mic, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AuthModal } from "./components/AuthModal";
import { GeneratorForm } from "./components/GeneratorForm";
import { Header } from "./components/Header";
import { HistorySection } from "./components/HistorySection";
import { OutputCanvas } from "./components/OutputCanvas";
import { PlansSection } from "./components/PlansSection";
import { ToolsGrid } from "./components/ToolsGrid";
import { VideoStudio } from "./components/VideoStudio";
import { VoiceoverStudio } from "./components/VoiceoverStudio";
import { CREDITS_PER_GENERATION, useAuth } from "./contexts/AuthContext";
import {
  AUDIENCE_PRESETS,
  CONTENT_CATEGORIES,
  type ToolPreset,
  type VoiceoverToolPreset,
} from "./data/presets";
import type {
  ContentLength,
  ContentType,
  DraftRecord,
  WritingTone,
} from "./types/content";

const HISTORY_STORAGE_KEY = "ai_hub_draft_history_v1";
const MAX_HISTORY_ITEMS = 30;

function loadSavedHistory(): DraftRecord[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const {
    user,
    profile,
    profileLoading,
    cloudDrafts,
    consumeCredits,
    saveCloudDraft,
    deleteCloudDraft,
  } = useAuth();

  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [studioMode, setStudioMode] = useState<"text" | "video" | "voiceover">("text");
  const [selectedVoiceoverPreset, setSelectedVoiceoverPreset] =
    useState<VoiceoverToolPreset | null>(null);
  const [contentType, setContentType] = useState<ContentType>("Instagram Caption");
  const [categoryChoice, setCategoryChoice] = useState<string>("General");
  const [customCategory, setCustomCategory] = useState<string>("");
  const [tone, setTone] = useState<WritingTone>("Professional");
  const [length, setLength] = useState<ContentLength>("Medium");
  const [audienceChoice, setAudienceChoice] = useState<string>("General Readers");
  const [customAudience, setCustomAudience] = useState<string>("");
  const [prompt, setPrompt] = useState<string>("");

  const [generatedContent, setGeneratedContent] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);
  const [history, setHistory] = useState<DraftRecord[]>(() => loadSavedHistory());

  const abortControllerRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const studioRef = useRef<HTMLElement | null>(null);

  const displayedHistory = user ? cloudDrafts : history;

  const effectiveAudience =
    audienceChoice === "Custom"
      ? customAudience.trim() || "General Readers"
      : audienceChoice;

  const effectiveCategory =
    categoryChoice === "Custom"
      ? customCategory.trim() || "General"
      : categoryChoice;

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [history]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (elapsedTimerRef.current) {
        window.clearInterval(elapsedTimerRef.current);
      }
    };
  }, []);

  const saveDraft = (
    finalText: string,
    resolvedAudience: string,
    resolvedCategory: string
  ) => {
    if (!finalText.trim()) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const record: DraftRecord = {
      id,
      type: contentType,
      category: resolvedCategory,
      tone,
      length,
      audience: resolvedAudience,
      prompt: prompt.trim(),
      content: finalText,
      createdAt: Date.now(),
    };
    if (user) {
      void saveCloudDraft({
        id,
        type: contentType,
        category: resolvedCategory,
        tone,
        length,
        audience: resolvedAudience,
        prompt: prompt.trim(),
        content: finalText,
      });
    } else {
      setHistory((prev) => [record, ...prev].slice(0, MAX_HISTORY_ITEMS));
    }
  };

  const handleStop = () => {
    if (elapsedTimerRef.current) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setValidationError("Please enter a topic before generating content.");
      return;
    }

    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    if (!profile || profile.creditsRemaining < CREDITS_PER_GENERATION) {
      setErrorMessage(
        `You need at least ${CREDITS_PER_GENERATION} credits to generate content.`
      );
      return;
    }

    setValidationError(null);
    setErrorMessage(null);
    setGeneratedContent("");
    setCopied(false);

    const deducted = await consumeCredits();
    if (!deducted) {
      setErrorMessage(
        `Insufficient credits. Each generation requires ${CREDITS_PER_GENERATION} credits.`
      );
      return;
    }

    abortControllerRef.current?.abort();
    if (elapsedTimerRef.current) {
      window.clearInterval(elapsedTimerRef.current);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const startMs = performance.now();
    setElapsedSeconds(0);
    setIsGenerating(true);

    elapsedTimerRef.current = window.setInterval(() => {
      setElapsedSeconds((performance.now() - startMs) / 1000);
    }, 100);

    let accumulated = "";
    const resolvedAudience = effectiveAudience;
    const resolvedCategory = effectiveCategory;

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          type: contentType,
          category: resolvedCategory,
          tone,
          length,
          audience: resolvedAudience,
          prompt: prompt.trim(),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let message = "Unable to generate content right now.";
        try {
          const payload = await response.json();
          if (payload?.error) message = payload.error;
        } catch {
          // Use fallback error message
        }
        throw new Error(message);
      }

      if (!response.body) {
        const data = await response.json();
        accumulated = data.content || "";
        setGeneratedContent(accumulated);
        saveDraft(accumulated, resolvedAudience, resolvedCategory);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const rawEvent of events) {
          const lines = rawEvent.split("\n");
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const jsonText = line.slice(5).trim();
            if (!jsonText) continue;

            const parsed = JSON.parse(jsonText) as {
              text?: string;
              done?: boolean;
              error?: string;
            };

            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              accumulated += parsed.text;
              setGeneratedContent(accumulated);
            }
          }
        }
      }

      if (accumulated.trim()) {
        saveDraft(accumulated, resolvedAudience, resolvedCategory);
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        if (accumulated.trim()) {
          saveDraft(accumulated, resolvedAudience, resolvedCategory);
        }
        return;
      }
      setErrorMessage(
        (error as Error).message ||
          "Could not generate content. Please check your server connection and try again."
      );
    } finally {
      if (elapsedTimerRef.current) {
        window.clearInterval(elapsedTimerRef.current);
        elapsedTimerRef.current = null;
      }
      setElapsedSeconds((performance.now() - startMs) / 1000);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedContent.trim()) return;
    try {
      await navigator.clipboard.writeText(generatedContent);
      setCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage("Clipboard access was blocked by your browser. Please select and copy the text manually.");
    }
  };

  const handleDownload = () => {
    if (!generatedContent.trim()) return;
    const blob = new Blob([generatedContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = contentType.toLowerCase().replace(/\s+/g, "-");
    link.href = url;
    link.download = `ai-hub-${slug}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleNewDraft = () => {
    handleStop();
    setPrompt("");
    setGeneratedContent("");
    setValidationError(null);
    setErrorMessage(null);
    setCopied(false);
    setElapsedSeconds(null);
    studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectTool = (tool: ToolPreset) => {
    setStudioMode("text");
    setContentType(tool.contentType);
    setTone(tool.recommendedTone);
    setLength(tool.recommendedLength);
    setAudienceChoice(tool.recommendedAudience);
    setValidationError(null);
    if (!prompt.trim()) {
      setPrompt(tool.samplePrompt);
    }
    studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectVoiceoverTool = (tool: VoiceoverToolPreset) => {
    setStudioMode("voiceover");
    setSelectedVoiceoverPreset(tool);
    studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleLoadDraft = (draft: DraftRecord) => {
    handleStop();
    setElapsedSeconds(null);
    setStudioMode("text");
    setContentType(draft.type);
    const savedCategory = draft.category || "General";
    if (CONTENT_CATEGORIES.includes(savedCategory)) {
      setCategoryChoice(savedCategory);
      setCustomCategory("");
    } else {
      setCategoryChoice("Custom");
      setCustomCategory(savedCategory);
    }
    setTone(draft.tone);
    setLength(draft.length);
    if (AUDIENCE_PRESETS.includes(draft.audience)) {
      setAudienceChoice(draft.audience);
      setCustomAudience("");
    } else {
      setAudienceChoice("Custom");
      setCustomAudience(draft.audience);
    }
    setPrompt(draft.prompt);
    setGeneratedContent(draft.content);
    setValidationError(null);
    setErrorMessage(null);
    studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDeleteDraft = (id: string) => {
    if (user) {
      void deleteCloudDraft(id);
    } else {
      setHistory((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleClearHistory = () => {
    if (user) {
      void Promise.all(cloudDrafts.map((d) => deleteCloudDraft(d.id)));
    } else {
      setHistory([]);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFC] text-[#111827]">
      <Header
        historyCount={displayedHistory.length}
        userName={profile?.displayName || user?.displayName || null}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        <section
          id="studio"
          ref={studioRef}
          className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center mb-8">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] sm:text-[2.625rem] leading-[1.15] [text-wrap:balance]">
              Create Content with <span className="text-[#6D28D9]">AI</span>
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#52526B]">
              Generate tailored captions, scripts, articles, stories, voiceovers, and motion videos in seconds.
            </p>

            <div className="mt-6 inline-flex flex-wrap items-center justify-center rounded-lg border border-[#E4E4EC] bg-[#F4F4F8] p-1">
              <button
                type="button"
                onClick={() => setStudioMode("text")}
                className={`inline-flex min-h-10 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  studioMode === "text"
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#52526B] hover:text-[#111827]"
                }`}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Written Content</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioMode("video")}
                className={`inline-flex min-h-10 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  studioMode === "video"
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#52526B] hover:text-[#111827]"
                }`}
              >
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>Video Generator</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioMode("voiceover")}
                className={`inline-flex min-h-10 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  studioMode === "voiceover"
                    ? "bg-white text-[#111827] shadow-xs"
                    : "text-[#52526B] hover:text-[#111827]"
                }`}
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
                <span>Voiceover Studio</span>
              </button>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4EC] bg-white px-4 py-3">
            {user ? (
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#52526B]">
                <span className="font-mono font-semibold tabular-nums text-[#111827]">
                  {profileLoading
                    ? "Loading credits..."
                    : `${(profile?.creditsRemaining ?? 0).toLocaleString()} credits`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{CREDITS_PER_GENERATION} credits per use</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#52526B]">
                <span>
                  Sign up free for <strong className="font-semibold text-[#111827]">1,000,000,000 credits</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>{CREDITS_PER_GENERATION} credits per use</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              {studioMode === "text" && (
                <button
                  type="button"
                  onClick={handleNewDraft}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E4E4EC] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] whitespace-nowrap transition-colors duration-150 hover:bg-[#F4F4F8] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#52526B]" aria-hidden="true" />
                  <span>New Draft</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex min-h-9 items-center rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3 py-1.5 text-xs font-semibold text-[#6D28D9] whitespace-nowrap transition-colors duration-150 hover:bg-[#F3EEFF] cursor-pointer"
              >
                {user ? "Account & Credits" : "Sign In / Sign Up"}
              </button>
            </div>
          </div>

          {studioMode === "video" ? (
            <VideoStudio onOpenAuth={() => setAuthModalOpen(true)} />
          ) : studioMode === "voiceover" ? (
            <VoiceoverStudio
              onOpenAuth={() => setAuthModalOpen(true)}
              selectedPreset={selectedVoiceoverPreset}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-5">
                <GeneratorForm
                  contentType={contentType}
                  category={categoryChoice}
                  customCategory={customCategory}
                  tone={tone}
                  length={length}
                  audience={audienceChoice}
                  customAudience={customAudience}
                  prompt={prompt}
                  validationError={validationError}
                  isGenerating={isGenerating}
                  isSignedIn={Boolean(user)}
                  onContentTypeChange={setContentType}
                  onCategoryChange={setCategoryChoice}
                  onCustomCategoryChange={setCustomCategory}
                  onToneChange={setTone}
                  onLengthChange={setLength}
                  onAudienceChange={setAudienceChoice}
                  onCustomAudienceChange={setCustomAudience}
                  onPromptChange={(val) => {
                    setPrompt(val);
                    if (validationError && val.trim()) {
                      setValidationError(null);
                    }
                  }}
                  onGenerate={handleGenerate}
                  onStop={handleStop}
                />
              </div>

              <div className="lg:col-span-7">
                <OutputCanvas
                  content={generatedContent}
                  isGenerating={isGenerating}
                  errorMessage={errorMessage}
                  copied={copied}
                  contentType={contentType}
                  category={effectiveCategory}
                  tone={tone}
                  length={length}
                  audience={effectiveAudience}
                  canRegenerate={Boolean(prompt.trim())}
                  elapsedSeconds={elapsedSeconds}
                  onCopy={handleCopy}
                  onDownload={handleDownload}
                  onRegenerate={handleGenerate}
                />
              </div>
            </div>
          )}
        </section>

        <ToolsGrid
          activeContentType={contentType}
          activeStudioMode={studioMode}
          activeVoiceoverToolId={selectedVoiceoverPreset?.id ?? null}
          onSelectTool={handleSelectTool}
          onSelectVoiceoverTool={handleSelectVoiceoverTool}
        />

        <PlansSection onOpenAuth={() => setAuthModalOpen(true)} />

        <HistorySection
          history={displayedHistory}
          isCloudSynced={Boolean(user)}
          onLoadDraft={handleLoadDraft}
          onDeleteDraft={handleDeleteDraft}
          onClearHistory={handleClearHistory}
        />
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      <footer className="border-t border-[#E4E4EC] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <span className="font-display text-sm font-bold text-[#111827]">
              AI HUB
            </span>
            <span className="mx-2 text-[#E4E4EC]" aria-hidden="true">
              ·
            </span>
            <span className="text-sm text-[#52526B]">
              Made with AI. Created for everyone.
            </span>
          </div>
          <p className="text-xs text-[#52526B]">
            © 2026 AI HUB. All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

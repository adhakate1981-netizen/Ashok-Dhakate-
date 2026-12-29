import { ArrowRight, Square } from "lucide-react";
import {
  AUDIENCE_PRESETS,
  CONTENT_CATEGORIES,
  CONTENT_LENGTHS,
  CONTENT_TYPES,
  WRITING_TONES,
} from "../data/presets";
import type { ContentLength, ContentType, WritingTone } from "../types/content";

interface GeneratorFormProps {
  contentType: ContentType;
  category: string;
  customCategory: string;
  tone: WritingTone;
  length: ContentLength;
  audience: string;
  customAudience: string;
  prompt: string;
  validationError: string | null;
  isGenerating: boolean;
  isSignedIn?: boolean;
  onContentTypeChange: (value: ContentType) => void;
  onCategoryChange: (value: string) => void;
  onCustomCategoryChange: (value: string) => void;
  onToneChange: (value: WritingTone) => void;
  onLengthChange: (value: ContentLength) => void;
  onAudienceChange: (value: string) => void;
  onCustomAudienceChange: (value: string) => void;
  onPromptChange: (value: string) => void;
  onGenerate: () => void;
  onStop: () => void;
}

export function GeneratorForm({
  contentType,
  category,
  customCategory,
  tone,
  length,
  audience,
  customAudience,
  prompt,
  validationError,
  isGenerating,
  isSignedIn = false,
  onContentTypeChange,
  onCategoryChange,
  onCustomCategoryChange,
  onToneChange,
  onLengthChange,
  onAudienceChange,
  onCustomAudienceChange,
  onPromptChange,
  onGenerate,
  onStop,
}: GeneratorFormProps) {
  const activeLengthHint =
    CONTENT_LENGTHS.find((item) => item.value === length)?.hint ?? "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) {
      onStop();
      return;
    }
    onGenerate();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-full flex-col justify-between rounded-xl border border-[#E4E4EC] bg-white p-6"
    >
      <div className="space-y-5">
        <div className="border-b border-[#E4E4EC] pb-4">
          <h2 className="font-display text-lg font-semibold text-[#111827]">
            AI Content Generator
          </h2>
          <p className="mt-1 text-sm text-[#52526B]">
            Configure format, voice, length, and audience before generating.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="content-type"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Content Type
            </label>
            <select
              id="content-type"
              value={contentType}
              onChange={(e) => onContentTypeChange(e.target.value as ContentType)}
              className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] transition-colors duration-150 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
            >
              {CONTENT_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="writing-tone"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Writing Tone
            </label>
            <select
              id="writing-tone"
              value={tone}
              onChange={(e) => onToneChange(e.target.value as WritingTone)}
              className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] transition-colors duration-150 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
            >
              {WRITING_TONES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-[#111827]">
              Content Length
            </span>
            <span className="font-mono text-xs tabular-nums text-[#52526B]">
              {activeLengthHint}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Content Length"
            className="grid grid-cols-3 gap-1 rounded-lg border border-[#E4E4EC] bg-[#F4F4F8] p-1"
          >
            {CONTENT_LENGTHS.map((option) => {
              const selected = length === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onLengthChange(option.value)}
                  className={`min-h-10 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#6D28D9] ${
                    selected
                      ? "bg-white text-[#111827] shadow-xs"
                      : "text-[#52526B] hover:text-[#111827]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="content-category"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Category / Style
            </label>
            <select
              id="content-category"
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] transition-colors duration-150 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
            >
              {CONTENT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value="Custom">Custom Category...</option>
            </select>

            {category === "Custom" && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => onCustomCategoryChange(e.target.value)}
                placeholder="e.g., Anime, True Crime, Sci-Fi..."
                maxLength={80}
                aria-label="Custom Content Category"
                className="mt-2.5 min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#8E8EA0] transition-colors duration-150 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
              />
            )}
          </div>

          <div>
            <label
              htmlFor="target-audience"
              className="mb-1.5 block text-sm font-medium text-[#111827]"
            >
              Target Audience
            </label>
            <select
              id="target-audience"
              value={audience}
              onChange={(e) => onAudienceChange(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] transition-colors duration-150 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
            >
              {AUDIENCE_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {preset}
                </option>
              ))}
              <option value="Custom">Custom Audience...</option>
            </select>

            {audience === "Custom" && (
              <input
                type="text"
                value={customAudience}
                onChange={(e) => onCustomAudienceChange(e.target.value)}
                placeholder="e.g., Indie SaaS designers, busy parents..."
                maxLength={120}
                aria-label="Custom Target Audience"
                className="mt-2.5 min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#8E8EA0] transition-colors duration-150 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
              />
            )}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label
              htmlFor="topic-prompt"
              className="text-sm font-medium text-[#111827]"
            >
              Topic or Brief
            </label>
            <span className="font-mono text-xs tabular-nums text-[#52526B]">
              {prompt.length}/4000
            </span>
          </div>
          <textarea
            id="topic-prompt"
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            rows={5}
            maxLength={4000}
            placeholder="Describe what content you want to create, key points to include, or a product/story angle..."
            className="w-full resize-y rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] px-3.5 py-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#8E8EA0] transition-colors duration-150 focus:border-[#6D28D9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
          />
          {validationError && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
              {validationError}
            </p>
          )}
        </div>
      </div>

      <div className="mt-6 pt-2">
        {isGenerating ? (
          <button
            type="submit"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E4E4EC] bg-[#F4F4F8] px-5 py-3 text-sm font-semibold text-[#111827] whitespace-nowrap transition-colors duration-150 hover:bg-[#EAEAF0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] cursor-pointer"
          >
            <Square className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Stop Generating</span>
          </button>
        ) : (
          <button
            type="submit"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#6D28D9] px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#5B21B6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] cursor-pointer"
          >
            <span>
              {isSignedIn ? "Generate Content (20 credits)" : "Sign In to Generate"}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  );
}

import { Check, Copy, Download, FileText, Loader2, RotateCcw } from "lucide-react";
import type { ContentLength, ContentType, WritingTone } from "../types/content";

interface OutputCanvasProps {
  content: string;
  isGenerating: boolean;
  errorMessage: string | null;
  copied: boolean;
  contentType: ContentType;
  category: string;
  tone: WritingTone;
  length: ContentLength;
  audience: string;
  canRegenerate: boolean;
  elapsedSeconds: number | null;
  onCopy: () => void;
  onDownload: () => void;
  onRegenerate: () => void;
}

export function OutputCanvas({
  content,
  isGenerating,
  errorMessage,
  copied,
  contentType,
  category,
  tone,
  length,
  audience,
  canRegenerate,
  elapsedSeconds,
  onCopy,
  onDownload,
  onRegenerate,
}: OutputCanvasProps) {
  const trimmed = content.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const charCount = content.length;

  return (
    <div className="flex h-full flex-col rounded-xl border border-[#E4E4EC] bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4EC] pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#111827]">
            Generated Content
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#52526B]">
            <span>{contentType}</span>
            {category && category !== "General" && (
              <>
                <span aria-hidden="true">·</span>
                <span>{category}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{tone}</span>
            <span aria-hidden="true">·</span>
            <span>{length}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-44">{audience}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isGenerating && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D28D9]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Writing...</span>
              {elapsedSeconds !== null && (
                <span className="font-mono tabular-nums text-[#52526B]">
                  {elapsedSeconds.toFixed(1)}s
                </span>
              )}
            </span>
          )}
          {!isGenerating && trimmed && (
            <span className="font-mono text-xs tabular-nums text-[#52526B]">
              {elapsedSeconds !== null ? `Ready in ${elapsedSeconds.toFixed(1)}s · ` : ""}
              {wordCount} words · {charCount} chars
            </span>
          )}
        </div>
      </div>

      <div className="my-5 flex-1 overflow-y-auto rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-5 min-h-72">
        {errorMessage ? (
          <div
            role="alert"
            className="flex h-full min-h-56 flex-col items-start justify-center gap-2 text-left"
          >
            <p className="text-sm font-semibold text-[#DC2626]">
              Generation could not be completed
            </p>
            <p className="text-sm leading-relaxed text-[#52526B]">{errorMessage}</p>
          </div>
        ) : !content && isGenerating ? (
          <div className="space-y-3 py-2" aria-label="Generating content">
            <div className="h-4 w-3/4 rounded bg-[#EAEAF0] animate-pulse" />
            <div className="h-4 w-full rounded bg-[#EAEAF0] animate-pulse" />
            <div className="h-4 w-5/6 rounded bg-[#EAEAF0] animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-[#EAEAF0] animate-pulse" />
          </div>
        ) : content ? (
          <div className="whitespace-pre-wrap text-[15px] leading-[1.7] text-[#111827]">
            {content}
          </div>
        ) : (
          <div className="flex h-full min-h-56 flex-col items-center justify-center text-center px-4">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4EC] bg-white text-[#52526B]">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-[#111827]">
              Your AI-generated content will appear here
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#52526B]">
              Choose your format, tone, length, and audience on the left—or click any card below in Explore Tools to get started.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopy}
            disabled={!trimmed}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-4 py-2 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownload}
            disabled={!trimmed}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-4 py-2 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] cursor-pointer"
          >
            <Download className="h-4 w-4 text-[#52526B]" aria-hidden="true" />
            <span>Download</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onRegenerate}
          disabled={!canRegenerate || isGenerating}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-[#6D28D9] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F3EEFF] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Regenerate</span>
        </button>
      </div>
    </div>
  );
}

import {
  BookOpen,
  Camera,
  Lightbulb,
  Mic,
  PenTool,
  ShoppingBag,
  Users,
  Video,
  Wand2,
} from "lucide-react";
import type { ReactNode } from "react";
import {
  AI_TOOLS,
  VOICEOVER_TOOLS,
  type ToolPreset,
  type VoiceoverToolPreset,
} from "../data/presets";
import type { ContentType } from "../types/content";

interface ToolsGridProps {
  activeContentType: ContentType;
  activeStudioMode: "text" | "video" | "voiceover";
  activeVoiceoverToolId?: string | null;
  onSelectTool: (tool: ToolPreset) => void;
  onSelectVoiceoverTool: (tool: VoiceoverToolPreset) => void;
}

const TOOL_ICONS: Record<string, ReactNode> = {
  "instagram-ai": <Camera className="h-5 w-5" aria-hidden="true" />,
  "youtube-ai": <Video className="h-5 w-5" aria-hidden="true" />,
  "blog-writer": <PenTool className="h-5 w-5" aria-hidden="true" />,
  "story-ai": <BookOpen className="h-5 w-5" aria-hidden="true" />,
  "product-ai": <ShoppingBag className="h-5 w-5" aria-hidden="true" />,
  "idea-generator": <Lightbulb className="h-5 w-5" aria-hidden="true" />,
  "voiceover-narrator": <Mic className="h-5 w-5" aria-hidden="true" />,
  "podcast-dialogue": <Users className="h-5 w-5" aria-hidden="true" />,
  "voice-designer": <Wand2 className="h-5 w-5" aria-hidden="true" />,
};

export function ToolsGrid({
  activeContentType,
  activeStudioMode,
  activeVoiceoverToolId,
  onSelectTool,
  onSelectVoiceoverTool,
}: ToolsGridProps) {
  return (
    <section
      id="explore-tools"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 border-t border-[#E4E4EC]"
    >
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111827]">
            Explore AI Tools
          </h2>
          <p className="mt-1 text-sm text-[#52526B]">
            Select any writing or voiceover workflow to configure the studio with tailored voice, style, and starter direction.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {AI_TOOLS.map((tool) => {
          const isSelected =
            activeStudioMode === "text" &&
            activeContentType === tool.contentType;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool)}
              className={`group flex flex-col items-start rounded-xl border p-5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] ${
                isSelected
                  ? "border-[#6D28D9] bg-[#F3EEFF]/45"
                  : "border-[#E4E4EC] bg-white hover:border-[#C4B5FD] hover:bg-[#FAFAFC]"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 ${
                    isSelected
                      ? "border-[#DDD6FE] bg-white text-[#6D28D9]"
                      : "border-[#E4E4EC] bg-[#FAFAFC] text-[#52526B] group-hover:text-[#6D28D9]"
                  }`}
                >
                  {TOOL_ICONS[tool.id]}
                </div>
                <span className="text-xs font-medium text-[#52526B]">
                  {tool.recommendedLength} · {tool.recommendedTone}
                </span>
              </div>

              <h3 className="mt-4 font-display text-base font-semibold text-[#111827]">
                {tool.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#52526B]">
                {tool.description}
              </p>
            </button>
          );
        })}

        {VOICEOVER_TOOLS.map((vTool) => {
          const isSelected =
            activeStudioMode === "voiceover" &&
            activeVoiceoverToolId === vTool.id;
          return (
            <button
              key={vTool.id}
              type="button"
              onClick={() => onSelectVoiceoverTool(vTool)}
              className={`group flex flex-col items-start rounded-xl border p-5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] ${
                isSelected
                  ? "border-[#6D28D9] bg-[#F3EEFF]/45"
                  : "border-[#E4E4EC] bg-white hover:border-[#C4B5FD] hover:bg-[#FAFAFC]"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors duration-150 ${
                    isSelected
                      ? "border-[#DDD6FE] bg-white text-[#6D28D9]"
                      : "border-[#E4E4EC] bg-[#FAFAFC] text-[#52526B] group-hover:text-[#6D28D9]"
                  }`}
                >
                  {TOOL_ICONS[vTool.id]}
                </div>
                <span className="text-xs font-medium text-[#52526B]">
                  {vTool.badge}
                </span>
              </div>

              <h3 className="mt-4 font-display text-base font-semibold text-[#111827]">
                {vTool.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#52526B]">
                {vTool.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}

import { RotateCw, Trash2 } from "lucide-react";
import { useState } from "react";
import type { DraftRecord } from "../types/content";

interface HistorySectionProps {
  history: DraftRecord[];
  isCloudSynced?: boolean;
  onLoadDraft: (draft: DraftRecord) => void;
  onDeleteDraft: (id: string) => void;
  onClearHistory: () => void;
}

function formatTimestamp(ts: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ts));
}

export function HistorySection({
  history,
  isCloudSynced = false,
  onLoadDraft,
  onDeleteDraft,
  onClearHistory,
}: HistorySectionProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <section
      id="history"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 border-t border-[#E4E4EC]"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111827]">
            Recent Drafts
          </h2>
          <p className="mt-1 text-sm text-[#52526B]">
            {isCloudSynced
              ? "Synced privately to your account so you can revisit or refine any previous output."
              : "Saved locally in your browser so you can revisit or refine any previous output."}
          </p>
        </div>

        {history.length > 0 && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="min-h-10 rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#B91C1C] cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-10 rounded-lg border border-[#E4E4EC] bg-white px-3.5 py-2 text-xs font-medium text-[#52526B] whitespace-nowrap shrink-0 hover:bg-[#F4F4F8] cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-10 rounded-lg border border-[#E4E4EC] bg-white px-3.5 py-2 text-xs font-medium text-[#52526B] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] hover:text-[#111827] cursor-pointer"
              >
                Clear History
              </button>
            )}
          </div>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-[#E4E4EC] bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#111827]">No drafts saved yet</p>
          <p className="mt-1 text-xs text-[#52526B]">
            Generated content will appear here automatically for quick reuse.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E4E4EC] rounded-xl border border-[#E4E4EC] bg-white">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#52526B]">
                  <span className="font-medium text-[#111827]">{item.type}</span>
                  {item.category && item.category !== "General" && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{item.tone}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.length}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.audience}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatTimestamp(item.createdAt)}
                  </span>
                </div>

                <p className="mt-1.5 text-sm font-medium text-[#111827] truncate">
                  {item.prompt}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#52526B] line-clamp-2">
                  {item.content}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadDraft(item)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#E4E4EC] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F4F4F8] cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5 text-[#52526B]" aria-hidden="true" />
                  <span>Load</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDraft(item.id)}
                  aria-label={`Delete draft: ${item.prompt}`}
                  className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-[#E4E4EC] bg-white p-2 text-[#52526B] transition-colors duration-150 hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

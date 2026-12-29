import { Check } from "lucide-react";
import { CREDITS_PER_GENERATION, INITIAL_BILLION_CREDITS, useAuth } from "../contexts/AuthContext";

interface PlansSectionProps {
  onOpenAuth: () => void;
}

export function PlansSection({ onOpenAuth }: PlansSectionProps) {
  const { user, profile } = useAuth();
  const totalGenerations = Math.floor(
    INITIAL_BILLION_CREDITS / CREDITS_PER_GENERATION
  );

  return (
    <section
      id="plans"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 border-t border-[#E4E4EC]"
    >
      <div className="mb-8 max-w-2xl">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[#111827]">
          1 Billion Credits
        </h2>
        <p className="mt-1 text-sm text-[#52526B]">
          No monthly quotas or subscriptions. Every account starts with 1,000,000,000 credits, and every generation uses only {CREDITS_PER_GENERATION} credits.
        </p>
      </div>

      <div className="rounded-xl border border-[#6D28D9] bg-white p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-3xl font-bold tabular-nums text-[#111827] sm:text-4xl">
                1,000,000,000
              </span>
              <span className="text-sm font-medium text-[#52526B]">
                credits included · {CREDITS_PER_GENERATION} credits per use
              </span>
            </div>

            <ul className="mt-5 space-y-2.5 text-sm text-[#52526B]">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#6D28D9] shrink-0" aria-hidden="true" />
                <span>
                  {totalGenerations.toLocaleString()} total generations ({CREDITS_PER_GENERATION} credits per text or video)
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#6D28D9] shrink-0" aria-hidden="true" />
                <span>All content types, categories (Horror, Cartoons, Funny, UGC), and 1D–4D videos up to 10 minutes</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#6D28D9] shrink-0" aria-hidden="true" />
                <span>Private cloud-synced draft history across your devices</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-3 rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-5">
            {user ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#52526B]">
                    Your Credit Balance
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#6D28D9]">
                    {CREDITS_PER_GENERATION} / use
                  </span>
                </div>
                <p className="font-mono text-2xl font-bold tabular-nums text-[#111827]">
                  {(profile?.creditsRemaining ?? 0).toLocaleString()}
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#E4E4EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] transition-colors duration-150 hover:bg-[#F4F4F8] cursor-pointer"
                >
                  Manage Account
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#111827]">
                  Ready to start creating?
                </p>
                <p className="text-xs leading-relaxed text-[#52526B]">
                  Sign up with Google in one click to receive 1,000,000,000 credits right away.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="mt-1 min-h-11 w-full rounded-lg bg-[#6D28D9] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#5B21B6] cursor-pointer"
                >
                  Sign Up Free (1 Billion Credits)
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

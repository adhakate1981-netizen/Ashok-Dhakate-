import { Check, Loader2, LogOut, X } from "lucide-react";
import { useState } from "react";
import { CREDITS_PER_GENERATION, useAuth } from "../contexts/AuthContext";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const {
    user,
    profile,
    profileLoading,
    authError,
    signInWithGoogle,
    signOut,
    clearAuthError,
  } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    const ok = await signInWithGoogle();
    setSubmitting(false);
    if (ok) {
      onClose();
    }
  };

  const handleSignOut = async () => {
    await signOut();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/35 px-4 backdrop-blur-[2px]"
      onClick={() => {
        clearAuthError();
        onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#E4E4EC] bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E4EC] pb-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-lg font-semibold text-[#111827]"
            >
              {user ? "Your Account & Credits" : "Sign In or Sign Up"}
            </h2>
            <p className="mt-1 text-xs text-[#52526B]">
              {user
                ? "Manage your 1,000,000,000 credit balance and active session."
                : "Create an account in one click to receive 1,000,000,000 credits."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              clearAuthError();
              onClose();
            }}
            aria-label="Close account modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4EC] text-[#52526B] hover:bg-[#F4F4F8] hover:text-[#111827] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!user ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-4 space-y-2.5 text-sm text-[#52526B]">
              <div className="flex items-center gap-2 text-[#111827] font-medium">
                <Check className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
                <span>1,000,000,000 credits included on sign-up</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
                <span>Only {CREDITS_PER_GENERATION} credits per generation (text or video)</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-[#6D28D9]" aria-hidden="true" />
                <span>Cloud-synced script & draft history</span>
              </div>
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">
                {authError}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={submitting}
              className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg bg-[#6D28D9] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#5B21B6] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Connecting Google Account...</span>
                </>
              ) : (
                <span>Continue with Google</span>
              )}
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#E4E4EC] bg-[#FAFAFC] p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#111827]">
                  {profile?.displayName || user.displayName || "Creator"}
                </p>
                <p className="truncate text-xs text-[#52526B]">
                  {profile?.email || user.email}
                </p>
              </div>
              <span className="text-xs font-semibold text-[#6D28D9] whitespace-nowrap shrink-0">
                1B Credits
              </span>
            </div>

            <div className="rounded-lg border border-[#E4E4EC] bg-white p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-[#52526B]">
                  Credits Remaining
                </span>
                <span className="font-mono text-xs tabular-nums text-[#52526B]">
                  {CREDITS_PER_GENERATION} credits / use
                </span>
              </div>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#111827]">
                {profileLoading
                  ? "Loading..."
                  : (profile?.creditsRemaining ?? 0).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-[#52526B]">
                Flat 1,000,000,000 credit balance with no monthly limits. Every generation uses {CREDITS_PER_GENERATION} credits.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E4E4EC] bg-white px-4 py-2 text-sm font-medium text-[#52526B] transition-colors duration-150 hover:bg-[#F4F4F8] hover:text-[#111827] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

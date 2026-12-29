interface HeaderProps {
  historyCount: number;
  userName: string | null;
  onOpenAuth: () => void;
}

export function Header({ historyCount, userName, onOpenAuth }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E4EC] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#studio"
          className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D28D9]"
        >
          AI HUB
        </a>

        <nav
          aria-label="Primary"
          className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#52526B]"
        >
          <a
            href="#studio"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#111827] hover:underline underline-offset-4"
          >
            Studio
          </a>
          <a
            href="#explore-tools"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#111827] hover:underline underline-offset-4"
          >
            Explore Tools
          </a>
          <a
            href="#plans"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#111827] hover:underline underline-offset-4"
          >
            Credits
          </a>
          <a
            href="#history"
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#111827] hover:underline underline-offset-4"
          >
            History{historyCount > 0 ? ` (${historyCount})` : ""}
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-10 max-w-44 truncate rounded-lg bg-[#6D28D9] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#5B21B6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D28D9] cursor-pointer"
          >
            {userName ? userName : "Sign In"}
          </button>
        </div>
      </div>
    </header>
  );
}

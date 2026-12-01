import { useState } from "react";
import { categories } from "../data/categories";
// ?inline embeds the logo in the built page so it stands alone
import logo from "../assets/testvale-logo.png?inline";

export type NavTarget = "dashboard" | "updates" | string;

interface Props {
  active: NavTarget;
  onNav: (t: NavTarget) => void;
  /** Desktop only: whether the side panel is open. */
  open: boolean;
  onToggle: () => void;
  unseen: number;
}

export function Logo({ className = "" }: { className?: string }) {
  return <img src={logo} alt="Testvale Surgery" className={className} />;
}

function NavList({
  active,
  onNav,
  unseen,
}: {
  active: NavTarget;
  onNav: (t: NavTarget) => void;
  unseen: number;
}) {
  return (
    <nav aria-label="Document categories" className="flex-1 overflow-y-auto thin-scroll">
      <button
        type="button"
        onClick={() => onNav("dashboard")}
        aria-current={active === "dashboard" ? "page" : undefined}
        className={`flex w-full items-center gap-3 border-b border-rule px-4 py-3 text-left transition ${
          active === "dashboard" ? "bg-sheet" : "hover:bg-sheet/70"
        }`}
        style={active === "dashboard" ? { boxShadow: "inset 3px 0 0 #0079c2" } : undefined}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-nhs" fill="none" stroke="currentColor" strokeWidth="1.9">
          <rect x="3" y="4" width="8" height="7" />
          <rect x="13" y="4" width="8" height="7" />
          <rect x="3" y="13" width="8" height="7" />
          <rect x="13" y="13" width="8" height="7" />
        </svg>
        <span className="flex-1 text-[14px] font-semibold tracking-tight text-ink">In-tray dashboard</span>
        <span className="caption tabular text-ink-soft">{categories.length}</span>
      </button>

      <button
        type="button"
        onClick={() => onNav("updates")}
        className="flex w-full items-center gap-3 border-b border-rule px-4 py-3 text-left transition hover:bg-sheet/70"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-nhs" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z" strokeLinejoin="round" />
          <path d="M10 20.5a2 2 0 004 0" strokeLinecap="round" />
        </svg>
        <span className="flex-1 text-[14px] font-semibold tracking-tight text-ink">Latest updates</span>
        {unseen > 0 && (
          <span className="caption tabular rounded-full bg-alarm px-1.5 py-0.5 text-white">{unseen > 9 ? "9+" : unseen}</span>
        )}
      </button>

      <button
        type="button"
        onClick={() => onNav("protocol")}
        aria-current={active === "protocol" ? "page" : undefined}
        className={`flex w-full items-center gap-3 border-b border-rule px-4 py-3 text-left transition ${
          active === "protocol" ? "bg-sheet" : "hover:bg-sheet/70"
        }`}
        style={active === "protocol" ? { boxShadow: "inset 3px 0 0 #0079c2" } : undefined}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-nhs" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
          <path d="M4 5h7v15H4zM13 5h7v15h-7z" />
          <path d="M6.5 9h2M15.5 9h2M6.5 12.5h2M15.5 12.5h2" strokeLinecap="round" />
        </svg>
        <span className="flex-1 text-[14px] font-semibold tracking-tight text-ink">Protocol reference</span>
        <span className="caption text-ink-soft">A–Z</span>
      </button>

      <p className="caption px-4 pb-1.5 pt-5 text-kraft-deep">Tools</p>
      <button
        type="button"
        onClick={() => onNav("bp-calculator")}
        className="flex w-full items-center gap-3 border-y border-rule px-4 py-3 text-left transition hover:bg-sheet/70"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-nhs" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
          <rect x="5" y="3" width="14" height="18" rx="1.5" />
          <path d="M8 7h8v3H8z" />
          <path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01" strokeLinecap="round" strokeWidth="2.4" />
        </svg>
        <span className="flex-1 text-[14px] font-semibold tracking-tight text-ink">Blood pressure calculator</span>
      </button>

      <p className="caption px-4 pb-1.5 pt-5 text-kraft-deep">Document categories</p>
      <ul>
        {categories.map((c) => {
          const on = active === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onNav(c.id)}
                aria-current={on ? "page" : undefined}
                className={`flex w-full items-start gap-3 border-b border-rule/70 px-4 py-2.5 text-left transition ${
                  on ? "bg-sheet" : "hover:bg-sheet/70"
                }`}
                style={on ? { boxShadow: "inset 3px 0 0 #0079c2" } : undefined}
              >
                <span className="caption tabular mt-[3px] shrink-0 text-kraft-deep">{c.code}</span>
                <span className="min-w-0 flex-1 text-[13.5px] font-medium leading-snug text-ink">
                  {c.title}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function Rail({ active, onNav, open, onToggle, unseen }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const go = (t: NavTarget) => {
    onNav(t);
    setMobileOpen(false);
  };

  return (
    <>
      {/* ---------------------------- desktop rail ---------------------------- */}
      <aside
        aria-label="Side panel"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-y-0 left-0 z-30 hidden w-[276px] flex-col border-r border-rule-strong bg-[#e9eff4] transition-transform duration-300 ease-out lg:flex ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-2 border-b border-rule bg-white px-4 py-4">
          <div className="min-w-0">
            <Logo className="h-[52px] w-auto" />
            <p className="caption mt-2.5 text-nhs-dark">Clinical Coding Knowledge Hub</p>
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label="Close side panel"
            title="Close side panel"
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-rule text-ink-soft transition hover:border-nhs hover:text-nhs"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <NavList active={active} onNav={go} unseen={unseen} />
      </aside>

      {/* ---------------------------- mobile bar ---------------------------- */}
      <header className="sticky top-0 z-30 border-b border-rule-strong bg-white lg:hidden">
        <div className="flex items-center gap-3 px-4 py-2">
          <Logo className="h-9 w-auto shrink-0" />
          <p className="caption min-w-0 flex-1 truncate text-nhs-dark">Clinical Coding Hub</p>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            className="caption flex items-center gap-1.5 border border-rule bg-sheet px-3 py-2 text-ink"
          >
            {mobileOpen ? "Close" : "Menu"}
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.6">
              {mobileOpen ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
        {mobileOpen && (
          <div className="veil max-h-[75vh] overflow-y-auto border-t border-rule bg-[#e9eff4] thin-scroll">
            <NavList active={active} onNav={go} unseen={unseen} />
          </div>
        )}
      </header>
    </>
  );
}

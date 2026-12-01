import { useEffect, useMemo, useRef, useState } from "react";
import {
  DAYS,
  NORMAL_TEXT,
  SLOTS,
  average,
  codeFor,
  emptyGrid,
  evaluateGrid,
  isNormal,
  limitFor,
  lowestOf,
  parseReadings,
  pasteToGrid,
  type BpMode,
  type Grid,
  type Reading,
} from "../utils/bp";

const MODES: { id: BpMode; label: string; hint: string }[] = [
  { id: "home", label: "7-day home", hint: "Day 1 is ignored. Lowest reading per time slot, then averaged." },
  { id: "ambulatory", label: "24hr report", hint: "Enter the average printed on the 24hr report. Checked against Home limits." },
  { id: "clinic", label: "In practice", hint: "Readings taken in practice (FOTS). Lowest reading per sitting, then averaged." },
];

const fmt = (r: Reading) => `${r.sys}/${r.dia}`;

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        });
      }}
      className="caption border border-rule bg-sheet px-2.5 py-1.5 text-nhs-dark transition hover:border-nhs"
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export default function BpCalculator({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<BpMode>("home");
  const [age, setAge] = useState("");
  const [grid, setGrid] = useState<Grid>(emptyGrid);
  const [paste, setPaste] = useState("");
  const [pasteNote, setPasteNote] = useState("");
  const [ambulatory, setAmbulatory] = useState("");
  const [sittings, setSittings] = useState<string[]>(["", "", ""]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      prevFocus?.focus();
    };
  }, [onClose]);

  /* ------------------------------ calculation ------------------------------ */
  const calc = useMemo(() => {
    if (mode === "home") {
      const ev = evaluateGrid(grid);
      return { used: ev.used, avg: average(ev.used), errors: ev.errors, slots: ev.slots };
    }
    if (mode === "ambulatory") {
      const { readings, errors } = parseReadings(ambulatory);
      const r = readings[0] ?? null;
      return { used: r ? [r] : [], avg: r, errors: readings.length > 1 ? [...errors, "Enter one average only"] : errors, slots: [] };
    }
    const per = sittings.map((t) => parseReadings(t));
    const used = per.map((p) => lowestOf(p.readings)).filter((r): r is Reading => !!r);
    const errors = per.flatMap((p, i) => p.errors.map((e) => `Sitting ${i + 1}: ${e}`));
    return { used, avg: average(used), errors, slots: [] };
  }, [mode, grid, ambulatory, sittings]);

  const ageNum = Number(age);
  const ageValid = age.trim() !== "" && Number.isFinite(ageNum) && ageNum >= 16 && ageNum <= 120;
  const limit = ageValid ? limitFor(mode, ageNum) : null;
  const normal = calc.avg && limit ? isNormal(calc.avg, limit) : null;

  const reset = () => {
    setGrid(emptyGrid());
    setPaste("");
    setPasteNote("");
    setAmbulatory("");
    setSittings(["", "", ""]);
    setAge("");
  };

  const applyPaste = () => {
    const { grid: g, overflow } = pasteToGrid(paste);
    setGrid(g);
    const filled = g.flat().filter(Boolean).length;
    setPasteNote(
      `${filled} time slot${filled === 1 ? "" : "s"} filled${overflow ? ` · ${overflow} line(s) beyond Day 7 were left out` : ""}. Check the grid below.`,
    );
  };

  const inputCls =
    "w-full border border-rule bg-sheet px-2.5 py-2 font-mono text-[13px] text-ink placeholder:text-ink-soft/60 focus:border-nhs focus:outline-none";

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label="Blood pressure calculator">
      <div className="veil absolute inset-0 bg-ink/55 backdrop-blur-[2px]" onClick={onClose} />

      <div className="drawer-in thin-scroll relative flex h-full w-full max-w-[720px] flex-col overflow-y-auto border-l border-rule-strong bg-paper shadow-[-24px_0_60px_-30px_rgba(20,36,51,0.8)]">
        {/* masthead */}
        <div className="sticky top-0 z-10 border-b border-rule bg-paper/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="caption bg-nhs px-2 py-1.5 text-white">Tool</span>
              <span className="caption hidden text-ink-soft sm:inline">Correspondence Filtering Protocol · BP</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={reset}
                className="caption border border-rule bg-sheet px-2.5 py-2 text-ink-soft transition hover:border-alarm hover:text-alarm"
              >
                Clear all
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close calculator"
                title="Close (Esc)"
                className="flex h-9 w-9 items-center justify-center border-2 border-ink bg-ink text-paper transition hover:border-nhs hover:bg-nhs"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <header className="border-b border-rule px-4 pb-4 pt-5 sm:px-6">
          <h2 className="text-[26px] font-bold leading-[1.12] tracking-tight text-ink sm:text-[30px]">
            Blood pressure calculator
          </h2>
          <p className="mt-2 max-w-[60ch] text-[13.5px] leading-relaxed text-ink-soft">
            Works out the BP to code and what to do next, using the practice protocol. Nothing typed here is
            saved or sent anywhere. Do not enter patient names or NHS numbers.
          </p>
        </header>

        {/* 1. type + age */}
        <section className="border-b border-rule px-4 py-4 sm:px-6">
          <p className="caption text-kraft-deep">Step 1 · Reading type and age</p>
          <div className="mt-2.5 grid grid-cols-3 border border-rule" role="tablist" aria-label="Reading type">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`border-r border-rule px-2 py-2.5 text-[13.5px] font-semibold tracking-tight transition last:border-r-0 ${
                  mode === m.id ? "bg-nhs text-white" : "bg-sheet text-ink hover:bg-nhs-wash"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[12.5px] text-ink-soft">{MODES.find((m) => m.id === mode)?.hint}</p>

          <label className="mt-3.5 flex flex-wrap items-center gap-3">
            <span className="text-[13.5px] font-semibold text-ink">Patient age</span>
            <input
              type="number"
              inputMode="numeric"
              min={16}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="eg 64"
              className={`${inputCls} w-24`}
            />
            {ageValid && limit && (
              <span className="caption text-ink-soft">
                {ageNum >= 80 ? "80 or over" : "Under 80"} · normal if below{" "}
                <span className="tabular text-nhs-dark">{fmt(limit)}</span>
              </span>
            )}
            {age && !ageValid && <span className="caption text-alarm">Enter an age between 16 and 120</span>}
          </label>
        </section>

        {/* 2. readings */}
        <section className="border-b border-rule px-4 py-4 sm:px-6">
          <p className="caption text-kraft-deep">Step 2 · Readings</p>

          {mode === "home" && (
            <>
              <details className="mt-2.5 border border-rule bg-sheet">
                <summary className="caption cursor-pointer px-3 py-2.5 text-nhs-dark">Paste readings (optional)</summary>
                <div className="border-t border-rule p-3">
                  <p className="text-[12.5px] leading-relaxed text-ink-soft">
                    One line per time slot, in order: Day 1 morning, Day 1 evening, Day 2 morning… Put readings
                    taken together on the same line. You can also start a line with “Day 3 PM”.
                  </p>
                  <textarea
                    value={paste}
                    onChange={(e) => setPaste(e.target.value)}
                    rows={5}
                    placeholder={"142/88 138/91\n136/84\nDay 2 AM 131/80, 129/82"}
                    className={`${inputCls} mt-2 resize-y`}
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={applyPaste}
                      disabled={!paste.trim()}
                      className="caption border border-ink bg-ink px-3 py-2 text-paper transition hover:bg-nhs-dark disabled:opacity-40"
                    >
                      Fill grid
                    </button>
                    {pasteNote && <span className="text-[12.5px] text-ink-soft">{pasteNote}</span>}
                  </div>
                </div>
              </details>

              <div className="mt-3 overflow-hidden border border-rule">
                <div className="grid grid-cols-[64px_1fr_1fr] border-b border-rule bg-[#e9eff4]">
                  <span className="caption px-2.5 py-2 text-ink-soft">Day</span>
                  {SLOTS.map((s) => (
                    <span key={s} className="caption border-l border-rule px-2.5 py-2 text-ink-soft">
                      {s}
                    </span>
                  ))}
                </div>
                {Array.from({ length: DAYS }, (_, d) => (
                  <div
                    key={d}
                    className={`grid grid-cols-[64px_1fr_1fr] border-b border-rule last:border-b-0 ${d === 0 ? "bg-rule/40" : "bg-sheet"}`}
                  >
                    <span className="flex flex-col justify-center px-2.5 py-1.5">
                      <span className="tabular text-[13px] font-semibold text-ink">{d + 1}</span>
                      {d === 0 && <span className="caption text-[8.5px] text-kraft-deep">Ignored</span>}
                    </span>
                    {SLOTS.map((_, s) => {
                      const slot = calc.slots.find((x) => x.day === d && x.slot === s);
                      const multi = slot && slot.readings.length > 1 && slot.used;
                      return (
                        <div key={s} className="border-l border-rule p-1.5">
                          <input
                            value={grid[d][s]}
                            onChange={(e) => {
                              const v = e.target.value;
                              setGrid((g) => g.map((row, i) => (i === d ? row.map((c, j) => (j === s ? v : c)) : row)));
                            }}
                            aria-label={`Day ${d + 1} ${SLOTS[s].toLowerCase()}`}
                            placeholder="142/88"
                            className={`${inputCls} py-1.5 ${d === 0 ? "text-ink-soft line-through decoration-ink-soft/50" : ""} ${
                              slot?.errors.length ? "border-alarm" : ""
                            }`}
                          />
                          {multi && !slot.ignored && (
                            <span className="caption mt-1 block text-[8.5px] text-nhs-dark">Lowest used · {fmt(slot.used!)}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </>
          )}

          {mode === "ambulatory" && (
            <label className="mt-2.5 block">
              <span className="text-[13.5px] font-semibold text-ink">Average BP from the 24hr report</span>
              <input
                value={ambulatory}
                onChange={(e) => setAmbulatory(e.target.value)}
                placeholder="eg 138/86"
                className={`${inputCls} mt-1.5 max-w-[200px]`}
              />
            </label>
          )}

          {mode === "clinic" && (
            <div className="mt-2.5 space-y-2">
              {sittings.map((t, i) => {
                const p = parseReadings(t);
                const low = lowestOf(p.readings);
                return (
                  <div key={i} className="flex items-center gap-2.5">
                    <span className="caption w-[72px] shrink-0 text-ink-soft">Sitting {i + 1}</span>
                    <input
                      value={t}
                      onChange={(e) => setSittings((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))}
                      placeholder="142/88, 138/91"
                      className={`${inputCls} ${p.errors.length ? "border-alarm" : ""}`}
                    />
                    <span className="caption w-[92px] shrink-0 text-nhs-dark">
                      {p.readings.length > 1 && low ? `Lowest ${fmt(low)}` : ""}
                    </span>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => setSittings((xs) => [...xs, ""])}
                className="caption border border-rule bg-sheet px-2.5 py-1.5 text-nhs-dark transition hover:border-nhs"
              >
                + Add sitting
              </button>
            </div>
          )}

          {calc.errors.length > 0 && (
            <ul className="mt-3 space-y-1 border-l-[3px] border-alarm bg-[#fdf5f4] px-3 py-2">
              {calc.errors.map((e) => (
                <li key={e} className="text-[12.5px] text-ink">
                  {e} — not counted
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 3. result */}
        <section className="px-4 py-5 sm:px-6" aria-live="polite">
          <p className="caption text-kraft-deep">Step 3 · Result</p>

          {!calc.avg || !limit ? (
            <p className="mt-2 text-[13.5px] text-ink-soft">
              {!ageValid ? "Enter the patient's age" : "Enter readings"} to see the result.
            </p>
          ) : (
            <div
              className="mt-2.5 border-l-[4px] px-4 py-4"
              style={{ borderColor: normal ? "#0079c2" : "#da291c", background: normal ? "#e6f2fa" : "#fdf5f4" }}
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="caption text-ink-soft">Code as “{codeFor(mode)}”</p>
                  <p className="tabular mt-1 font-mono text-[40px] font-medium leading-none text-ink">{fmt(calc.avg)}</p>
                  <p className="caption mt-2 text-ink-soft">
                    {mode === "ambulatory"
                      ? "Average from report"
                      : `Average of ${calc.used.length} ${mode === "home" ? "time slot" : "sitting"}${calc.used.length === 1 ? "" : "s"}`}{" "}
                    · limit {fmt(limit)}
                  </p>
                </div>
                <span
                  className="stamp stamp-tilt stamp-in text-[12px]"
                  style={{ color: normal ? "#00548a" : "#da291c", backgroundColor: "#fff" }}
                >
                  {normal ? "Normal" : "Abnormal"}
                </span>
              </div>

              <div className="mt-4 border-t border-rule pt-3">
                <p className="caption text-kraft-deep">Action</p>
                {normal ? (
                  <p className="mt-1 text-[14px] font-medium leading-relaxed text-ink">
                    Send the patient a text: <span className="font-semibold">“{NORMAL_TEXT}”</span>. If there is no mobile
                    number, just file.
                  </p>
                ) : (
                  <p className="mt-1 text-[14px] font-medium leading-relaxed text-ink">
                    <span className="font-semibold">Send to the Pharmacist.</span>{" "}
                    {calc.avg.sys >= limit.sys && calc.avg.dia >= limit.dia
                      ? "Systolic and diastolic are both at or above the limit."
                      : calc.avg.sys >= limit.sys
                        ? "Systolic is at or above the limit."
                        : "Diastolic is at or above the limit."}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <CopyButton text={fmt(calc.avg)} label="Copy BP" />
                  {normal && <CopyButton text={NORMAL_TEXT} label="Copy text message" />}
                </div>
              </div>

              {mode === "home" && calc.used.length < 6 && (
                <p className="mt-3 text-[12.5px] text-ink-soft">
                  Only {calc.used.length} time slot{calc.used.length === 1 ? "" : "s"} counted after ignoring Day 1. Check the
                  readings are complete.
                </p>
              )}
              {mode === "ambulatory" && (
                <p className="mt-3 text-[12.5px] text-ink-soft">
                  The protocol groups 24hr readings with home readings, so they are coded as “Home BP reading”.
                </p>
              )}
            </div>
          )}

          <p className="caption mt-5 leading-[1.8] text-ink-soft">
            Normal ranges · Home: under 80 = 135/85, 80+ = 145/85 · Clinical: under 80 = 140/90, 80+ = 150/90
            <br />
            Normal means both numbers are below the limit
          </p>
        </section>
      </div>
    </div>
  );
}

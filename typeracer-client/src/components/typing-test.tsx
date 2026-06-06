import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { cn, calcWpm, countCorrect, buildDisplayWords } from "../lib/utils";
import RaceMode from "./race-mode";
import WordDisplay from "./word-display";
import { THEMES } from "../lib/themes";
import WpmGraph from "./wpm-graph";
import { WORDS, QUOTES } from "../lib/data";

const PUNCT = ".,!?;:";
type Mode = "time" | "words" | "quote" | "custom";
type GameState = "idle" | "running" | "done";
type AppMode = "solo" | "race";

const THEME_KEYS = Object.keys(THEMES);

type Config = {
  mode: Mode;
  duration: number;
  punctuation: boolean;
  numbers: boolean;
};

type Results = {
  wpm: number;
  accuracy: number;
  elapsed: number;
};

type HistoryEntry = {
  wpm: number;
  accuracy: number;
  mode: string;
  label: string;
  date: number;
};

function generateText(cfg: Config, customText?: string): string {
  if (cfg.mode === "custom" && customText && customText.trim())
    return customText.trim();
  if (cfg.mode === "quote")
    return QUOTES[Math.floor(Math.random() * QUOTES.length)];
  const count =
    cfg.mode === "words"
      ? cfg.duration === 0
        ? 3000
        : cfg.duration
      : cfg.duration === 0
        ? 3000
        : 250;
  const result: string[] = [];
  for (let i = 0; i < count; i++) {
    let word: string = WORDS[Math.floor(Math.random() * WORDS.length)];
    if (cfg.numbers && Math.random() < 0.15)
      word = String(Math.floor(Math.random() * 100));
    if (cfg.punctuation && Math.random() < 0.2)
      word += PUNCT[Math.floor(Math.random() * PUNCT.length)];
    result.push(word);
  }
  return result.join(" ");
}

function calcResults(typed: string, target: string, elapsed: number): Results {
  const correct = countCorrect(typed, target);
  const wpm = calcWpm(correct, elapsed * 1000);
  const accuracy =
    typed.length > 0
      ? Math.max(0, Math.floor((correct / typed.length) * 100))
      : 100;
  return { wpm, accuracy, elapsed: Math.round(elapsed) };
}

function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem("typeracer_history") || "[]");
  } catch {
    return [];
  }
}

function saveHistory(entry: HistoryEntry) {
  const h = loadHistory();
  h.unshift(entry);
  localStorage.setItem("typeracer_history", JSON.stringify(h.slice(0, 20)));
}

function Btn({
  onClick,
  title,
  children,
  accent,
  active,
}: {
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
  accent?: boolean;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "bg-transparent border-none cursor-pointer text-[0.85rem] px-2 py-1 rounded transition-colors flex items-center gap-1",
        accent
          ? active
            ? "text-c-accent"
            : "text-c-muted hover:text-c-accent"
          : active
            ? "text-c-text"
            : "text-c-muted hover:text-c-text",
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="bg-c-card inline-block h-4 w-px shrink-0" />;
}

export default function TypingTest() {
  const defaultConfig: Config = {
    mode: "time",
    duration: 60,
    punctuation: false,
    numbers: false,
  };
  const [config, setConfig] = useState<Config>(defaultConfig);
  const [customText, setCustomText] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [text, setText] = useState(() => generateText(defaultConfig));
  const [typed, setTyped] = useState("");
  const [gameState, setGameState] = useState<GameState>("idle");
  const [timeLeft, setTimeLeft] = useState(60);
  const [results, setResults] = useState<Results | null>(null);
  const [everWrong, setEverWrong] = useState<Set<number>>(new Set());
  const [theme, setTheme] = useState("dark");
  const [appMode, setAppMode] = useState<AppMode>(() => {
    return new URLSearchParams(window.location.search).get("room")
      ? "race"
      : "solo";
  });
  const [isFocused, setIsFocused] = useState(false);
  const [wpmHistory, setWpmHistory] = useState<number[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [showHistory, setShowHistory] = useState(false);
  const [caretPos, setCaretPos] = useState<{
    top: number;
    left: number;
    height: number;
  } | null>(null);
  const [showCustomDurModal, setShowCustomDurModal] = useState(false);
  const [customDurInput, setCustomDurInput] = useState("");
  const [elapsedTime, setElapsedTime] = useState(0);
  const [initialRoomCode] = useState(() => {
    const code = new URLSearchParams(window.location.search).get("room");
    return code ? code.toUpperCase() : "";
  });

  const hiddenRef = useRef<HTMLInputElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const typedRef = useRef("");
  const textRef = useRef(text);
  const configRef = useRef(config);
  const gsRef = useRef<GameState>("idle");
  const isFocusedRef = useRef(false);
  const wpmHistoryRef = useRef<number[]>([]);
  const customTextRef = useRef("");

  useEffect(() => {
    const root = document.documentElement;
    const t = THEMES[theme];
    root.style.setProperty("--bg", t.bg);
    root.style.setProperty("--text", t.text);
    root.style.setProperty("--muted", t.muted);
    root.style.setProperty("--accent", t.accent);
    root.style.setProperty("--error", t.error);
    root.style.setProperty("--card", t.card);
  }, [theme]);

  useEffect(() => {
    typedRef.current = typed;
  }, [typed]);
  useEffect(() => {
    textRef.current = text;
  }, [text]);
  useEffect(() => {
    configRef.current = config;
  }, [config]);
  useEffect(() => {
    gsRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    isFocusedRef.current = isFocused;
  }, [isFocused]);
  useEffect(() => {
    customTextRef.current = customText;
  }, [customText]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("room")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!wordsRef.current) return;
    const cursorEl =
      wordsRef.current.querySelector<HTMLElement>(".cursor-letter");
    if (!cursorEl) {
      setCaretPos(null);
      return;
    }
    const containerRect = wordsRef.current.getBoundingClientRect();
    const cursorRect = cursorEl.getBoundingClientRect();
    setCaretPos({
      top: cursorRect.top - containerRect.top + wordsRef.current.scrollTop,
      left: cursorRect.left - containerRect.left,
      height: cursorRect.height,
    });
  }, [typed, gameState, isFocused]);

  const doRestart = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const cfg = configRef.current;
    const newText = generateText(cfg, customTextRef.current);
    setText(newText);
    textRef.current = newText;
    setTyped("");
    typedRef.current = "";
    setGameState("idle");
    gsRef.current = "idle";
    setTimeLeft(cfg.mode === "time" ? cfg.duration : 0);
    setResults(null);
    setEverWrong(new Set());
    setIsFocused(false);
    isFocusedRef.current = false;
    setWpmHistory([]);
    wpmHistoryRef.current = [];
    setElapsedTime(0);
    setCaretPos(null);
    hiddenRef.current?.blur();
  }, []);

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    doRestart();
  }, [config, doRestart]);

  const doFinish = useCallback(
    (currentTyped: string, currentText: string, elapsedSecs: number) => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      const res = calcResults(currentTyped, currentText, elapsedSecs);
      setResults(res);
      setGameState("done");
      gsRef.current = "done";
      setIsFocused(false);

      const cfg = configRef.current;
      const label =
        cfg.mode === "time"
          ? `${cfg.duration}s`
          : cfg.mode === "words"
            ? `${cfg.duration}w`
            : cfg.mode === "quote"
              ? "quote"
              : "custom";
      const entry: HistoryEntry = {
        wpm: res.wpm,
        accuracy: res.accuracy,
        mode: cfg.mode,
        label,
        date: Date.now(),
      };
      saveHistory(entry);
      setHistory(loadHistory());
    },
    [],
  );

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (gsRef.current === "done") return;
      const val = e.target.value;
      if (val.length > textRef.current.length) return;

      const pos = val.length - 1;
      if (pos >= 0 && val[pos] !== textRef.current[pos]) {
        setEverWrong((prev) => {
          const s = new Set(prev);
          s.add(pos);
          return s;
        });
      }

      if (gsRef.current === "idle") {
        setGameState("running");
        gsRef.current = "running";
        startTimeRef.current = Date.now();
        const cfg = configRef.current;
        if (cfg.mode === "time") {
          if (cfg.duration === 0) {
            let elapsed = 0;
            timerRef.current = setInterval(() => {
              elapsed++;
              setElapsedTime(elapsed);
              const correct = countCorrect(typedRef.current, textRef.current);
              const snap = calcWpm(correct, elapsed * 1000);
              wpmHistoryRef.current = [...wpmHistoryRef.current, snap];
              setWpmHistory([...wpmHistoryRef.current]);
            }, 1000);
          } else {
            let secs = cfg.duration;
            timerRef.current = setInterval(() => {
              secs--;
              setTimeLeft(secs);
              const correct = countCorrect(typedRef.current, textRef.current);
              const snap = calcWpm(correct, Date.now() - startTimeRef.current);
              wpmHistoryRef.current = [...wpmHistoryRef.current, snap];
              setWpmHistory([...wpmHistoryRef.current]);
              if (secs <= 0) {
                clearInterval(timerRef.current!);
                timerRef.current = null;
                doFinish(typedRef.current, textRef.current, cfg.duration);
              }
            }, 1000);
          }
        }
      }

      setTyped(val);
      typedRef.current = val;

      const isInfinite =
        configRef.current.duration === 0 &&
        (configRef.current.mode === "time" ||
          configRef.current.mode === "words");
      if (
        configRef.current.mode !== "time" &&
        !isInfinite &&
        val.length >= textRef.current.length
      ) {
        doFinish(
          val,
          textRef.current,
          (Date.now() - startTimeRef.current) / 1000,
        );
      }
    },
    [doFinish],
  );

  useEffect(() => {
    let tabHeld = false;
    const kd = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        e.preventDefault();
        tabHeld = true;
      }
      if (e.key === "Enter" && tabHeld) doRestart();
    };
    const ku = (e: KeyboardEvent) => {
      if (e.key === "Tab") tabHeld = false;
    };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, [doRestart]);

  useEffect(() => {
    if (!wordsRef.current || gameState === "idle") return;
    const cursor =
      wordsRef.current.querySelector<HTMLElement>(".cursor-letter");
    if (!cursor) return;
    const containerRect = wordsRef.current.getBoundingClientRect();
    const cursorRect = cursor.getBoundingClientRect();
    const relativeTop =
      cursorRect.top - containerRect.top + wordsRef.current.scrollTop;
    wordsRef.current.scrollTop = Math.max(
      0,
      relativeTop - (cursorRect.height || 38),
    );
  }, [typed, gameState]);

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (appMode !== "solo") return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (
        gsRef.current === "idle" &&
        e.key.length === 1 &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        hiddenRef.current?.focus();
        setIsFocused(true);
        isFocusedRef.current = true;
      }
    };
    window.addEventListener("keydown", kd);
    return () => window.removeEventListener("keydown", kd);
  }, [appMode]);

  const focusTestArea = useCallback(() => {
    hiddenRef.current?.focus();
    setIsFocused(true);
    isFocusedRef.current = true;
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme((t) => {
      const i = THEME_KEYS.indexOf(t);
      return THEME_KEYS[(i + 1) % THEME_KEYS.length];
    });
  }, []);

  const applyCustomText = useCallback(() => {
    const txt = customText.trim();
    if (!txt) return;
    setShowCustomInput(false);
    const newText = txt;
    setText(newText);
    textRef.current = newText;
    setTyped("");
    typedRef.current = "";
    setGameState("idle");
    gsRef.current = "idle";
    setResults(null);
    setEverWrong(new Set());
    setWpmHistory([]);
    wpmHistoryRef.current = [];
    setIsFocused(false);
    isFocusedRef.current = false;
  }, [customText]);

  const cursorPos = typed.length;
  const displayWords = useMemo(() => buildDisplayWords(text), [text]);
  const completedWords = typed.split(" ").length - 1;
  const formatTime = (s: number) =>
    s < 60
      ? String(Math.max(0, s))
      : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const showCaret = caretPos && (isFocused || gameState === "running");

  return (
    <div className="flex min-h-screen flex-col">
      <input
        ref={hiddenRef}
        type="text"
        value={typed}
        onChange={handleInput}
        onBlur={() => {
          if (gsRef.current === "running") hiddenRef.current?.focus();
          else if (gsRef.current === "idle") {
            setIsFocused(false);
            isFocusedRef.current = false;
          }
        }}
        className="fixed top-0 left-0 -z-10 h-px w-px opacity-0"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />

      <div className="mx-auto flex min-h-screen w-4/5 max-w-240 flex-col px-4 py-7">
        <header className="mb-10 flex items-center">
          <button
            onClick={() => { setAppMode("solo"); doRestart(); }}
            className="flex cursor-pointer items-center gap-2.5 border-none bg-transparent p-0"
          >
            <svg width="32" height="24" viewBox="0 0 40 30">
              <rect
                x="2"
                y="4"
                width="36"
                height="22"
                rx="3"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
              />
              <rect x="7" y="10" width="4" height="4" rx="1" fill="var(--accent)" />
              <rect x="14" y="10" width="4" height="4" rx="1" fill="var(--accent)" />
              <rect x="21" y="10" width="4" height="4" rx="1" fill="var(--accent)" />
              <rect x="28" y="10" width="4" height="4" rx="1" fill="var(--accent)" />
              <rect x="7" y="17" width="4" height="4" rx="1" fill="var(--accent)" />
              <rect x="14" y="17" width="11" height="4" rx="1" fill="var(--accent)" />
              <rect x="28" y="17" width="4" height="4" rx="1" fill="var(--accent)" />
            </svg>
            <span className="text-c-accent text-[1.6rem] leading-none font-bold tracking-[-0.04em]">
              typeracer
            </span>
          </button>

          <nav className="ml-auto flex items-center gap-1">
            <Btn
              onClick={() => setAppMode((m) => (m === "solo" ? "race" : "solo"))}
              title={appMode === "solo" ? "multiplayer race mode" : "solo practice"}
              accent
              active={appMode === "race"}
            >
              {appMode === "solo" ? "⚡ race" : "⌨ solo"}
            </Btn>
            <Divider />
            <Btn onClick={cycleTheme} title={`theme: ${theme}`}>
              ◑ {theme}
            </Btn>
          </nav>
        </header>

        {appMode === "solo" && (
          <>
            {gameState !== "running" && !results && (
              <div className="mx-auto mb-7 flex w-fit flex-wrap items-center justify-center gap-2 text-[0.82rem]">
                {(() => {
                  const active =
                    config.mode === "time" || config.mode === "words";
                  return (
                    <div
                      className={cn(
                        "flex items-center gap-0.5 bg-c-card rounded-[10px] px-3 py-2 transition-opacity",
                        active ? "opacity-100" : "opacity-40",
                      )}
                    >
                      <label
                        className={cn(
                          "flex items-center px-1.5 py-0.5 rounded transition-colors select-none",
                          active ? "cursor-pointer" : "cursor-default",
                          config.punctuation && active
                            ? "text-c-accent"
                            : active
                              ? "text-c-muted hover:text-c-text"
                              : "text-c-muted",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={config.punctuation}
                          onChange={(e) => {
                            if (active)
                              setConfig((p) => ({
                                ...p,
                                punctuation: e.target.checked,
                              }));
                          }}
                          className="hidden"
                        />
                        @ punctuation
                      </label>
                      <label
                        className={cn(
                          "flex items-center px-1.5 py-0.5 rounded transition-colors select-none",
                          active ? "cursor-pointer" : "cursor-default",
                          config.numbers && active
                            ? "text-c-accent"
                            : active
                              ? "text-c-muted hover:text-c-text"
                              : "text-c-muted",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={config.numbers}
                          onChange={(e) => {
                            if (active)
                              setConfig((p) => ({
                                ...p,
                                numbers: e.target.checked,
                              }));
                          }}
                          className="hidden"
                        />
                        # numbers
                      </label>
                    </div>
                  );
                })()}

                <div className="bg-c-card flex items-center gap-0.5 rounded-[10px] px-3 py-2">
                  {[
                    { m: "time" as Mode, label: "⏱ time" },
                    { m: "words" as Mode, label: "A words" },
                    { m: "quote" as Mode, label: "❝ quote" },
                    { m: "custom" as Mode, label: "✎ custom" },
                  ].map(({ m, label }) => (
                    <button
                      key={m}
                      onClick={() => {
                        if (m === "custom") {
                          setConfig((p) => ({ ...p, mode: "custom" }));
                          setShowCustomInput(true);
                        } else {
                          setShowCustomInput(false);
                          setConfig((p) => ({
                            ...p,
                            mode: m,
                            duration:
                              m === "time" ? 60 : m === "words" ? 50 : 0,
                          }));
                        }
                      }}
                      className={cn(
                        "bg-transparent border-none cursor-pointer px-2 py-0.5 rounded transition-colors",
                        config.mode === m
                          ? "text-c-accent"
                          : "text-c-muted hover:text-c-text",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {(() => {
                  const showPill =
                    config.mode === "time" || config.mode === "words";
                  const presets =
                    config.mode === "words"
                      ? [10, 25, 50, 100]
                      : [15, 30, 60, 120];
                  const isCustomDur =
                    showPill && !presets.includes(config.duration);
                  return (
                    <div
                      className="bg-c-card flex shrink-0 items-center gap-0.5 overflow-hidden rounded-[10px]"
                      style={{
                        maxWidth: showPill ? "360px" : "0px",
                        opacity: showPill ? 1 : 0,
                        padding: showPill ? "8px 12px" : "8px 0px",
                        pointerEvents: showPill ? "auto" : "none",
                        transition:
                          "max-width 0.25s ease, opacity 0.2s ease, padding 0.25s ease",
                      }}
                    >
                      {presets.map((n) => (
                        <button
                          key={n}
                          onClick={() =>
                            setConfig((p) => ({ ...p, duration: n }))
                          }
                          className={cn(
                            "bg-transparent border-none cursor-pointer px-2 py-0.5 rounded transition-colors whitespace-nowrap",
                            config.duration === n
                              ? "text-c-accent"
                              : "text-c-muted hover:text-c-text",
                          )}
                        >
                          {n}
                        </button>
                      ))}
                      <button
                        onClick={() => {
                          setCustomDurInput(
                            isCustomDur && config.duration !== 0
                              ? String(config.duration)
                              : "",
                          );
                          setShowCustomDurModal(true);
                        }}
                        title="custom duration"
                        className={cn(
                          "bg-transparent border-none cursor-pointer flex items-center px-1.5 leading-none transition-colors whitespace-nowrap hover:text-c-text",
                          isCustomDur ? "text-c-accent" : "text-c-muted",
                        )}
                      >
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 13 13"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M9 1.5L11.5 4L4.5 11H1.5V8L9 1.5Z" />
                        </svg>
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}

            {showCustomDurModal &&
              (() => {
                const durVal = parseInt(customDurInput);
                const isZero = customDurInput.trim() !== "" && durVal === 0;
                const isTime = config.mode === "time";
                const applyDur = () => {
                  const n = parseInt(customDurInput);
                  if (!isNaN(n) && n >= 0)
                    setConfig((p) => ({ ...p, duration: n }));
                  setShowCustomDurModal(false);
                };
                return (
                  <div
                    onClick={() => setShowCustomDurModal(false)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="bg-c-card flex w-95 flex-col gap-4.5 rounded-2xl px-10 py-9 shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
                    >
                      <div className="text-c-muted text-[1.1rem] font-normal tracking-[0.02em]">
                        custom {isTime ? "time" : "word"} amount
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={customDurInput}
                        onChange={(e) => {
                          if (/^\d*$/.test(e.target.value))
                            setCustomDurInput(e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") applyDur();
                          if (e.key === "Escape") setShowCustomDurModal(false);
                        }}
                        autoFocus
                        placeholder={isTime ? "60" : "50"}
                        className={cn(
                          "bg-c-bg border-[1.5px] rounded-[10px] text-c-text text-[2rem] font-semibold px-4.5 py-3.5 outline-none w-full text-center tracking-wider transition-colors",
                          isZero
                            ? "border-c-accent/50"
                            : "border-c-muted/25",
                        )}
                      />
                      {isZero ? (
                        <div className="text-c-accent flex items-start gap-1.5 text-[0.8rem] leading-relaxed">
                          <span>⚠</span>
                          <span>
                            {isTime
                              ? "infinite mode — the timer will count up and never stop. press tab + enter to end the test."
                              : "infinite mode — words will repeat endlessly. press tab + enter to end the test."}
                          </span>
                        </div>
                      ) : (
                        <div className="text-c-muted text-[0.78rem] leading-normal">
                          enter 0 to start an infinite{" "}
                          {isTime ? "timed" : "words"} test
                        </div>
                      )}
                      <button
                        onClick={applyDur}
                        disabled={customDurInput.trim() === ""}
                        className={cn(
                          "bg-c-accent/13 border-none rounded-[10px] text-c-accent text-[0.9rem] p-3 tracking-[0.06em] transition-[background] hover:bg-c-accent/27",
                          customDurInput.trim()
                            ? "cursor-pointer opacity-100"
                            : "cursor-default opacity-40",
                        )}
                      >
                        apply
                      </button>
                    </div>
                  </div>
                );
              })()}

            {showCustomInput && !results && (
              <div className="mx-auto mb-7 flex w-full max-w-160 flex-col gap-2.5">
                <div className="text-c-muted text-[0.75rem] tracking-[0.06em] uppercase">
                  paste your custom text
                </div>
                <textarea
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Paste any text here and press Start…"
                  rows={4}
                  className="bg-c-card border-c-muted/20 text-c-text w-full resize-y rounded-lg border px-3.5 py-2.5 text-[0.9rem] outline-none"
                />
                <div className="flex gap-2">
                  <button
                    onClick={applyCustomText}
                    disabled={!customText.trim()}
                    className={cn(
                      "bg-c-accent border-none rounded-lg text-[#1a1a1a] font-bold text-[0.9rem] px-5 py-2",
                      customText.trim()
                        ? "cursor-pointer opacity-100"
                        : "cursor-default opacity-50",
                    )}
                  >
                    Start
                  </button>
                  <button
                    onClick={() => {
                      setShowCustomInput(false);
                      setConfig((p) => ({ ...p, mode: "time", duration: 60 }));
                    }}
                    className="border-c-muted/25 text-c-muted cursor-pointer rounded-lg border bg-transparent px-4 py-2 text-[0.85rem]"
                  >
                    cancel
                  </button>
                </div>
              </div>
            )}

            {results && (
              <div className="mt-8 flex flex-col items-center gap-8">
                <div className="flex flex-wrap items-end justify-center gap-18">
                  <div>
                    <div className="text-c-muted mb-1 text-[0.8rem] tracking-wider uppercase">
                      wpm
                    </div>
                    <div className="text-c-accent text-[5.5rem] leading-none font-bold">
                      {results.wpm}
                    </div>
                  </div>
                  <div>
                    <div className="text-c-muted mb-1 text-[0.8rem] tracking-wider uppercase">
                      accuracy
                    </div>
                    <div className="text-c-accent text-[3.5rem] leading-none font-semibold">
                      {results.accuracy}%
                    </div>
                  </div>
                  <div className="flex flex-col gap-4 pb-2">
                    <div>
                      <div className="text-c-muted text-[0.75rem] tracking-wider uppercase">
                        test type
                      </div>
                      <div className="text-c-accent mt-0.5">
                        {config.mode}{" "}
                        {config.mode === "time"
                          ? `· ${config.duration}s`
                          : config.mode === "words"
                            ? `· ${config.duration}w`
                            : ""}
                        {config.punctuation ? " · punct" : ""}
                        {config.numbers ? " · nums" : ""}
                      </div>
                    </div>
                    <div>
                      <div className="text-c-muted text-[0.75rem] tracking-wider uppercase">
                        time
                      </div>
                      <div className="text-c-accent mt-0.5">
                        {formatTime(results.elapsed)}
                      </div>
                    </div>
                  </div>
                </div>

                {wpmHistory.length >= 2 && (
                  <div className="w-full max-w-130">
                    <div className="text-c-muted mb-2 text-[0.72rem] tracking-wider uppercase">
                      wpm over time
                    </div>
                    <WpmGraph data={wpmHistory} />
                  </div>
                )}

                <button
                  onClick={doRestart}
                  title="restart (tab + enter)"
                  className="text-c-muted hover:text-c-text cursor-pointer rounded-lg border-none bg-transparent px-5 py-2 text-[2rem] transition-colors"
                >
                  ↺
                </button>

                {history.length > 0 && (
                  <div className="w-full max-w-130">
                    <button
                      onClick={() => setShowHistory((h) => !h)}
                      className="text-c-muted hover:text-c-text mb-2.5 flex cursor-pointer items-center gap-1.5 border-none bg-transparent p-0 text-[0.8rem] transition-colors"
                    >
                      {showHistory ? "▾" : "▸"} history ({history.length})
                    </button>
                    {showHistory && (
                      <div className="flex flex-col gap-1">
                        <div className="text-c-muted grid grid-cols-[1fr_3rem_3rem_5rem] gap-x-3 px-2 pb-1.5 text-[0.72rem] tracking-wider uppercase">
                          <span>mode</span>
                          <span className="text-right">wpm</span>
                          <span className="text-right">acc</span>
                          <span className="text-right">date</span>
                        </div>
                        {history.slice(0, 10).map((h, i) => (
                          <div
                            key={i}
                            className={cn(
                              "grid grid-cols-[1fr_3rem_3rem_5rem] gap-x-3 text-[0.83rem] px-2 py-1.75 rounded-md",
                              i === 0 ? "bg-c-accent/8" : "bg-c-card",
                            )}
                          >
                            <span className="text-c-muted">
                              {h.mode} · {h.label}
                            </span>
                            <span
                              className={cn(
                                "text-right",
                                i === 0
                                  ? "text-c-accent font-bold"
                                  : "text-c-text",
                              )}
                            >
                              {h.wpm}
                            </span>
                            <span className="text-c-muted text-right">
                              {h.accuracy}%
                            </span>
                            <span className="text-c-muted text-right text-[0.72rem]">
                              {new Date(h.date).toLocaleDateString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {!results && !showCustomInput && (
              <div className="flex-1">
                <div className="text-c-accent mb-1 min-h-10 text-[1.6rem] font-semibold">
                  {gameState !== "idle" &&
                    (config.mode === "time" && config.duration === 0
                      ? formatTime(elapsedTime)
                      : config.mode === "time"
                        ? formatTime(timeLeft)
                        : config.mode === "words"
                          ? `${completedWords} / ${config.duration === 0 ? "∞" : config.duration}`
                          : "")}
                </div>
                {config.duration === 0 &&
                  (config.mode === "time" || config.mode === "words") && (
                    <div className="text-c-muted mb-2.5 text-[0.72rem] tracking-[0.03em]">
                      ∞ infinite mode — tab + enter to stop
                    </div>
                  )}

                <div
                  className="relative cursor-text"
                  onClick={focusTestArea}
                >
                  <div ref={wordsRef} className="relative h-38 overflow-hidden">
                    {showCaret && (
                      <div
                        className="bg-c-accent pointer-events-none absolute z-4 w-0.5 rounded-xs"
                        style={{
                          top: caretPos!.top,
                          left: caretPos!.left,
                          height: caretPos!.height,
                          transition: "left 0.06s ease, top 0.08s ease",
                          animation: "caretBlink 1.1s step-end infinite",
                        }}
                      />
                    )}
                    <WordDisplay
                      displayWords={displayWords}
                      typed={typed}
                      cursorPos={cursorPos}
                      everWrong={everWrong}
                    />
                  </div>
                </div>

                <div className="mt-7 flex justify-center">
                  <button
                    onClick={doRestart}
                    title="restart (tab + enter)"
                    className="text-c-muted hover:text-c-text cursor-pointer rounded-lg border-none bg-transparent px-5 py-2 text-[1.6rem] transition-colors"
                  >
                    ↺
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {appMode === "race" && (
          <RaceMode
            onBack={() => setAppMode("solo")}
            initialRoomCode={initialRoomCode}
          />
        )}

        <footer className="text-c-muted mt-auto pt-10 text-center text-[0.72rem]">
          {appMode === "solo" && (
            <div className="mb-2.5">
              <kbd className="bg-c-card text-c-muted rounded-sm px-1.75 py-0.5 text-[0.7rem]">
                tab
              </kbd>
              {" + "}
              <kbd className="bg-c-card text-c-muted rounded-sm px-1.75 py-0.5 text-[0.7rem]">
                enter
              </kbd>
              {" — restart test"}
            </div>
          )}
          <div className="flex items-center justify-center gap-4">
            <span>{theme}</span>
            <span>·</span>
            <span>v2.0.0</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

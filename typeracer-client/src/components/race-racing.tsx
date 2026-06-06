import type { RefObject, MutableRefObject, ChangeEvent } from "react";
import { cn } from "../lib/utils";
import type { Player, RacePhase, WordChar, ChatCoreProps } from "../lib/types";
import ChatPanel from "./chat-panel";
import WordDisplay from "./word-display";

type Props = {
  players: Player[];
  myId: string;
  isSpectator: boolean;
  hiddenRef: RefObject<HTMLInputElement | null>;
  wordsRef: RefObject<HTMLDivElement | null>;
  typed: string;
  handleRaceInput: (e: ChangeEvent<HTMLInputElement>) => void;
  displayWords: WordChar[][];
  cursorPos: number;
  everWrong: Set<number>;
  chatProps: ChatCoreProps;
  phaseRef: MutableRefObject<RacePhase>;
};

export default function RaceRacing({
  players,
  myId,
  isSpectator,
  hiddenRef,
  wordsRef,
  typed,
  handleRaceInput,
  displayWords,
  cursorPos,
  everWrong,
  chatProps,
  phaseRef,
}: Props) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      {!isSpectator && (
        <input
          ref={hiddenRef}
          type="text"
          value={typed}
          onChange={handleRaceInput}
          onBlur={(e) => {
            if (phaseRef.current !== "racing") return;
            const focused = e.relatedTarget as HTMLElement | null;
            if (focused && (focused.tagName === "INPUT" || focused.tagName === "BUTTON")) return;
            hiddenRef.current?.focus();
          }}
          className="fixed top-0 left-0 -z-10 h-px w-px opacity-0"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      )}

      {isSpectator && (
        <div className="flex justify-center">
          <span className="text-c-accent border-c-accent/33 rounded-full border px-3 py-1 text-[0.78rem] tracking-[0.06em]">
            👁 SPECTATING
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {players.map((p) => {
          const isMe = p.id === myId && !isSpectator;
          const { wpm, progress } = p.status;
          return (
            <div key={p.id}>
              <div className="mb-1.25 flex justify-between text-[0.82rem]">
                <span className={cn(isMe ? "text-c-text font-semibold" : "text-c-muted")}>
                  {isMe ? "▶ " : ""}
                  {p.username}
                  {isMe ? " (you)" : ""}
                </span>
                <span className="text-c-muted">
                  {wpm} wpm · {progress}% done
                </span>
              </div>
              <div className="bg-c-card h-1.75 rounded">
                <div
                  className={cn(
                    "h-full rounded transition-[width] duration-250",
                    isMe ? "bg-c-accent" : "bg-c-muted",
                  )}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-c-muted/13 h-px" />

      {!isSpectator && (
        <div className="relative cursor-text" onClick={() => hiddenRef.current?.focus()}>
          <div ref={wordsRef} className="h-38 overflow-hidden">
            <WordDisplay
              displayWords={displayWords}
              typed={typed}
              cursorPos={cursorPos}
              everWrong={everWrong}
              fontSize="1.35rem"
            />
          </div>
        </div>
      )}

      <div className="bg-c-muted/13 h-px" />

      <ChatPanel {...chatProps} compact onAfterSend={() => hiddenRef.current?.focus()} />
    </div>
  );
}

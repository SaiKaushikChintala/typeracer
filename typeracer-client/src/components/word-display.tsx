import { cn } from "../lib/utils";
import type { WordChar } from "../lib/types";

type WordDisplayProps = {
  displayWords: WordChar[][];
  typed: string;
  cursorPos: number;
  everWrong: Set<number>;
  fontSize?: string;
};

export default function WordDisplay({
  displayWords,
  typed,
  cursorPos,
  everWrong,
  fontSize = "1.45rem",
}: WordDisplayProps) {
  return (
    <div className="flex flex-wrap leading-[2.6rem]" style={{ fontSize }}>
      {displayWords.map((chars, wi) => (
        <div key={wi} className="flex">
          {chars.map(({ char, pos }) => {
            const isCursor = pos === cursorPos;
            const isTyped = pos < cursorPos;
            const isCorrect = isTyped && typed[pos] === char;
            const isWrong = isTyped && typed[pos] !== char;
            return (
              <span
                key={pos}
                className={cn(
                  "inline-block text-c-muted",
                  isCursor && "cursor-letter",
                  char === " " && "min-w-[0.45em]",
                  isTyped && char === " " && isWrong && "bg-c-error text-c-error rounded-xs",
                  isTyped &&
                    char !== " " &&
                    (isCorrect
                      ? everWrong.has(pos)
                        ? "text-c-accent"
                        : "text-c-text"
                      : "text-c-error"),
                )}
              >
                {char}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

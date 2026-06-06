import { cn } from "../lib/utils";
import type { Player } from "../lib/types";

type Props = {
  countdown: number;
  isSpectator: boolean;
  players: Player[];
  myId: string;
};

export default function RaceCountdown({ countdown, isSpectator, players, myId }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4">
      <div className="text-c-muted text-[0.85rem] tracking-widest uppercase">
        {isSpectator ? "race starting in" : "race starts in"}
      </div>
      <div className="text-c-accent scale-[1.05] text-[7rem] leading-none font-bold transition-transform duration-300">
        {countdown}
      </div>
      <div className="text-c-muted text-[0.9rem]">
        {isSpectator ? "Get ready to watch!" : "Get your fingers ready!"}
      </div>
      {players.length > 0 && (
        <div className="mt-6 flex w-full max-w-120 flex-col gap-1.5">
          {players.map((p) => (
            <div key={p.id} className="flex items-center gap-2.5 text-[0.85rem]">
              <span
                className={cn(
                  "w-35 overflow-hidden text-ellipsis whitespace-nowrap",
                  p.id === myId ? "text-c-text" : "text-c-muted",
                )}
              >
                {p.username}
                {p.id === myId ? " (you)" : ""}
              </span>
              <div className="bg-c-card h-1 flex-1 rounded-xs">
                <div
                  className={cn(
                    "h-full rounded-xs w-0",
                    p.id === myId ? "bg-c-accent" : "bg-c-muted",
                  )}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

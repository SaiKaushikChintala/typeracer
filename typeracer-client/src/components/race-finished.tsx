import { cn } from "../lib/utils";
import type { Player, ChatCoreProps } from "../lib/types";
import ChatPanel from "./chat-panel";

type Props = {
  players: Player[];
  myId: string;
  winner: string | null;
  isHost: boolean;
  isSpectator: boolean;
  startRace: () => void;
  leaveRoom: () => void;
  chatProps: ChatCoreProps;
};

export default function RaceFinished({
  players,
  myId,
  winner,
  isHost,
  isSpectator,
  startRace,
  leaveRoom,
  chatProps,
}: Props) {
  const winnerName = players.find((p) => p.id === winner)?.username ?? "Unknown";
  const sortedPlayers = [...players].sort((a, b) => b.status.progress - a.status.progress);
  const myFinalProgress = players.find((p) => p.id === myId)?.status.progress ?? 0;
  const iWon = winner === myId && !isSpectator;

  return (
    <div className="flex flex-1 flex-col items-center gap-7 pt-4">
      <div className="text-center">
        <div className="text-[2.8rem]">{isSpectator ? "👁" : "🏆"}</div>
        <div className="text-c-accent mt-2 text-[1.8rem] font-bold">
          {isSpectator ? `${winnerName} wins!` : iWon ? "You win!" : `${winnerName} wins!`}
        </div>
        <div className="text-c-muted mt-1 text-[0.85rem]">
          {isSpectator
            ? "Great race to watch!"
            : iWon
              ? "Incredible speed!"
              : "Better luck next race"}
        </div>
      </div>

      <div className="w-full max-w-110">
        <div className="text-c-muted mb-3 text-xs tracking-[0.06em] uppercase">results</div>
        {sortedPlayers.map((p, i) => {
          const isWinner = p.id === winner;
          const isMe = p.id === myId && !isSpectator;
          const medals = ["🥇", "🥈", "🥉"];
          return (
            <div
              key={p.id}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg mb-2 border",
                isMe ? "bg-c-accent/9 border-c-accent/25" : "bg-c-card border-transparent",
              )}
            >
              <span className="w-7 text-[1.1rem]">{medals[i] || `${i + 1}.`}</span>
              <div className="flex-1">
                <div className={cn("text-[0.95rem]", isMe ? "text-c-text font-semibold" : "text-c-muted")}>
                  {p.username}
                  {isMe ? " (you)" : ""}
                </div>
                <div className="bg-c-muted/20 mt-1.25 h-1 rounded-xs">
                  <div
                    className={cn(
                      "h-full rounded-xs",
                      isWinner ? "bg-c-accent" : isMe ? "bg-c-text" : "bg-c-muted",
                    )}
                    style={{ width: `${p.status.progress}%` }}
                  />
                </div>
              </div>
              <div className="text-right">
                <div className={cn("text-[0.9rem]", isWinner ? "text-c-accent font-bold" : "text-c-muted")}>
                  {p.status.wpm} wpm
                </div>
                <div className="text-c-muted text-xs">{p.status.progress}%</div>
              </div>
            </div>
          );
        })}
      </div>

      {!isSpectator && myFinalProgress < 100 && !iWon && (
        <div className="text-c-muted text-[0.82rem]">
          You completed {myFinalProgress}% of the text
        </div>
      )}

      <div className="w-full max-w-110">
        <ChatPanel {...chatProps} compact />
      </div>

      <div className="flex gap-3">
        {isHost && !isSpectator && (
          <button
            onClick={startRace}
            className="bg-c-accent cursor-pointer rounded-lg border-none px-7 py-2.5 text-[0.9rem] font-bold whitespace-nowrap text-[#1a1a1a] transition-opacity hover:opacity-85"
          >
            ⚡ Race Again
          </button>
        )}
        <button
          onClick={leaveRoom}
          className="border-c-muted/33 text-c-muted hover:text-c-error cursor-pointer rounded-lg border bg-transparent px-5.5 py-2.5 text-[0.85rem] transition-colors"
        >
          Leave Room
        </button>
      </div>
    </div>
  );
}

import { cn } from "../lib/utils";
import type { Player, ChatCoreProps } from "../lib/types";
import ChatPanel from "./chat-panel";

type Props = {
  roomId: string;
  isHost: boolean;
  isSpectator: boolean;
  players: Player[];
  myId: string;
  onlineCount: number;
  copied: boolean;
  copiedLink: boolean;
  copyRoomCode: () => void;
  copyJoinLink: () => void;
  leaveRoom: () => void;
  setReadyState: (ready: boolean) => void;
  startRace: () => void;
  chatProps: ChatCoreProps;
};

export default function RaceWaiting({
  roomId,
  isHost,
  isSpectator,
  players,
  myId,
  onlineCount,
  copied,
  copiedLink,
  copyRoomCode,
  copyJoinLink,
  leaveRoom,
  setReadyState,
  startRace,
  chatProps,
}: Props) {
  const allReady = players.length >= 1 && players.every((p) => p.isReady);
  const nonReadyCount = players.filter((p) => !p.isReady).length;
  const myPlayer = players.find((p) => p.id === myId);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <div className="text-c-muted mb-1 text-[0.72rem] tracking-[0.06em] uppercase">
            room code
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-c-accent text-[1.8rem] font-bold tracking-[0.12em]">
              {roomId}
            </span>
            {!isSpectator && (
              <>
                <button
                  onClick={copyRoomCode}
                  className="border-c-muted/33 text-c-muted hover:text-c-text cursor-pointer rounded-lg border bg-transparent px-3 py-1.25 text-[0.78rem] whitespace-nowrap transition-colors"
                >
                  {copied ? "✓ copied" : "copy code"}
                </button>
                <button
                  onClick={copyJoinLink}
                  className="border-c-muted/33 text-c-muted hover:text-c-text cursor-pointer rounded-lg border bg-transparent px-3 py-1.25 text-[0.78rem] whitespace-nowrap transition-colors"
                >
                  {copiedLink ? "✓ copied" : "🔗 copy link"}
                </button>
              </>
            )}
            {isSpectator && (
              <span className="text-c-accent border-c-accent/33 rounded border px-2 py-0.75 text-[0.72rem]">
                👁 spectating
              </span>
            )}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="text-c-muted flex items-center gap-1.5 text-[0.82rem]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#4caf50]" />
            {onlineCount} online
          </div>
          <button
            onClick={leaveRoom}
            className="border-c-muted/33 text-c-muted hover:text-c-error cursor-pointer rounded-lg border bg-transparent px-4 py-2 text-[0.8rem] transition-colors"
          >
            leave
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-6">
        <div className="min-w-55 flex-1">
          <div className="text-c-muted mb-3 text-[0.75rem] tracking-[0.06em] uppercase">
            players ({players.length})
          </div>
          <div className="flex flex-col gap-2">
            {players.map((p, i) => (
              <div
                key={p.id}
                className={cn(
                  "flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border",
                  p.id === myId
                    ? "bg-c-accent/9 border-c-accent/25"
                    : "bg-c-card border-transparent",
                )}
              >
                <span className="text-c-muted text-[0.9rem]">{i + 1}</span>
                <span
                  className={cn(
                    "flex-1 text-[0.95rem]",
                    p.id === myId ? "text-c-text" : "text-c-muted",
                  )}
                >
                  {p.username}
                  {p.id === myId && (
                    <span className="text-c-muted text-[0.75rem]"> (you)</span>
                  )}
                </span>
                {i === 0 && (
                  <span className="text-c-accent text-[0.72rem]">host</span>
                )}
                <span
                  className={cn(
                    "text-[0.75rem]",
                    p.isReady ? "text-[#4caf50]" : "text-c-muted",
                  )}
                >
                  {p.isReady ? "✓ ready" : "…"}
                </span>
              </div>
            ))}
            {players.length === 0 && (
              <div className="text-c-muted px-3.5 py-3 text-[0.85rem]">
                Waiting for players…
              </div>
            )}
          </div>

          {!isHost && !isSpectator && myPlayer &&
            (myPlayer.isReady ? (
              <button
                onClick={() => setReadyState(false)}
                className="border-c-muted/25 text-c-muted hover:text-c-error hover:border-c-error/33 mt-3 w-full cursor-pointer rounded-lg border bg-transparent px-5 py-2.25 text-[0.9rem] transition-colors"
              >
                ✗ Not Ready
              </button>
            ) : (
              <button
                onClick={() => setReadyState(true)}
                className="bg-c-accent mt-3 w-full cursor-pointer rounded-lg border-none px-5 py-2.25 text-[0.9rem] font-bold text-[#1a1a1a] transition-opacity hover:opacity-85"
              >
                ✓ I'm Ready
              </button>
            ))}
        </div>

        <div className="flex min-w-55 flex-1 flex-col gap-2">
          <div className="text-c-muted text-[0.75rem] tracking-[0.06em] uppercase">
            room chat
          </div>
          <ChatPanel {...chatProps} />
        </div>
      </div>

      {!isSpectator && (
        <div className="text-c-muted bg-c-card rounded-lg p-2 text-center text-[0.8rem]">
          Share the link or code{" "}
          <span className="text-c-accent font-bold">{roomId}</span>{" "}
          with friends to race together
        </div>
      )}

      {!isSpectator &&
        (isHost ? (
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={startRace}
              disabled={!allReady}
              className={cn(
                "bg-c-accent border-none rounded-lg cursor-pointer text-[#1a1a1a] font-bold text-base px-10 py-3 transition-opacity whitespace-nowrap",
                allReady ? "hover:opacity-85" : "opacity-50 cursor-not-allowed",
              )}
            >
              ⚡ Start Race
            </button>
            {!allReady && players.length >= 1 && (
              <div className="text-c-muted text-[0.78rem]">
                waiting for {nonReadyCount} player{nonReadyCount !== 1 ? "s" : ""} to ready up
              </div>
            )}
            {players.length === 0 && (
              <div className="text-c-muted text-[0.78rem]">
                need at least 1 other player
              </div>
            )}
          </div>
        ) : (
          <div className="text-c-muted text-center text-[0.85rem]">
            Waiting for the host to start the race…
          </div>
        ))}

      {isSpectator && (
        <div className="text-c-muted text-center text-[0.85rem]">
          👁 Watching — race will start when the host begins
        </div>
      )}
    </div>
  );
}

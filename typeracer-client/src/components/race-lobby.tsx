import { cn } from "../lib/utils";

type Props = {
  isConnected: boolean;
  onlineCount: number;
  username: string;
  usernameInput: string;
  setUsernameInput: (v: string) => void;
  saveUsername: () => void;
  createRoom: () => void;
  joinInput: string;
  setJoinInput: (v: string) => void;
  joinRoom: (rid: string) => void;
  spectateRoom: (rid: string) => void;
  roomError: string;
  onBack?: () => void;
};

export default function RaceLobby({
  isConnected,
  onlineCount,
  username,
  usernameInput,
  setUsernameInput,
  saveUsername,
  createRoom,
  joinInput,
  setJoinInput,
  joinRoom,
  spectateRoom,
  roomError,
  onBack,
}: Props) {
  return (
    <div className="mt-6 flex flex-1 flex-col items-center gap-8">
      {onBack && (
        <div className="self-start">
          <button
            onClick={onBack}
            className="text-c-muted hover:text-c-text flex cursor-pointer items-center gap-1.5 border-none bg-transparent py-1 text-[0.85rem] transition-colors"
          >
            ← back to solo
          </button>
        </div>
      )}

      <div className="text-c-muted flex items-center gap-2 text-[0.82rem]">
        <span
          className={cn(
            "w-2 h-2 rounded-full inline-block",
            isConnected ? "bg-[#4caf50]" : "bg-c-muted",
          )}
        />
        {isConnected
          ? `${onlineCount} player${onlineCount !== 1 ? "s" : ""} online`
          : "connecting to server…"}
      </div>

      <div className="flex w-full max-w-110 flex-col gap-5">
        <div>
          <div className="text-c-muted mb-2 text-xs tracking-[0.06em] uppercase">your name</div>
          <div className="flex gap-2">
            <input
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveUsername();
              }}
              placeholder="enter a name"
              maxLength={20}
              className="bg-c-card border-c-muted/20 text-c-text w-full rounded-lg border px-3.5 py-2.5 text-[0.9rem] outline-none"
            />
            <button
              onClick={saveUsername}
              className="border-c-muted/33 text-c-muted hover:text-c-text cursor-pointer rounded-lg border bg-transparent px-4 py-2 text-[0.85rem] whitespace-nowrap transition-colors"
            >
              save
            </button>
          </div>
          {usernameInput !== username && (
            <div className="text-c-muted mt-1 text-[0.72rem]">
              press save or enter to confirm
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-c-muted text-xs tracking-[0.06em] uppercase">start a race</div>
          <button
            onClick={createRoom}
            disabled={!isConnected}
            className={cn(
              "bg-c-accent border-none rounded-lg cursor-pointer text-[#1a1a1a] font-bold text-[0.9rem] px-5 py-2.5 transition-opacity whitespace-nowrap",
              isConnected ? "hover:opacity-85" : "opacity-50 cursor-not-allowed",
            )}
          >
            + Create New Room
          </button>
        </div>

        <div className="text-c-muted flex items-center gap-3 text-xs">
          <div className="bg-c-muted/20 h-px flex-1" />
          or
          <div className="bg-c-muted/20 h-px flex-1" />
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-c-muted text-xs tracking-[0.06em] uppercase">join or watch a room</div>
          <div className="flex gap-2">
            <input
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") joinRoom(joinInput);
              }}
              placeholder="room code (e.g. AB12CD)"
              maxLength={6}
              className="bg-c-card border-c-muted/20 text-c-text w-full rounded-lg border px-3.5 py-2.5 text-[0.9rem] tracking-widest uppercase outline-none"
            />
            <button
              onClick={() => joinRoom(joinInput)}
              disabled={!isConnected || !joinInput.trim()}
              className={cn(
                "bg-c-accent border-none rounded-lg cursor-pointer text-[#1a1a1a] font-bold text-[0.9rem] px-5 py-2.5 transition-opacity whitespace-nowrap",
                isConnected && joinInput.trim() ? "hover:opacity-85" : "opacity-40 cursor-not-allowed",
              )}
            >
              Join
            </button>
            <button
              onClick={() => spectateRoom(joinInput)}
              disabled={!isConnected || !joinInput.trim()}
              className={cn(
                "bg-transparent border border-c-muted/33 rounded-lg cursor-pointer text-c-muted text-[0.85rem] px-4 py-2 transition-colors whitespace-nowrap",
                isConnected && joinInput.trim() ? "hover:text-c-text" : "opacity-40 cursor-not-allowed",
              )}
            >
              👁 Watch
            </button>
          </div>
        </div>

        {roomError && (
          <div className="text-c-error bg-c-error/9 rounded-lg px-3.5 py-2.5 text-center text-[0.85rem]">
            {roomError}
          </div>
        )}
      </div>
    </div>
  );
}

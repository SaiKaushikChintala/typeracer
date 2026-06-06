import { cn } from "../lib/utils";
import type { ChatCoreProps } from "../lib/types";

type ChatPanelProps = ChatCoreProps & { compact?: boolean; onAfterSend?: () => void };

export default function ChatPanel({
  chatMessages,
  chatInput,
  setChatInput,
  sendChat,
  chatEndRef,
  myId,
  compact,
  onAfterSend,
}: ChatPanelProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={cn(
          "overflow-y-auto flex flex-col gap-0.75 custom-scrollbar",
          compact ? "max-h-20" : "max-h-35 py-1.5",
        )}
      >
        {chatMessages.map((msg, i) => (
          <div key={i} className="text-[0.8rem] leading-[1.4]">
            {msg.type === "notification" ? (
              <span className="text-c-muted italic">
                {msg.username} {msg.value}
              </span>
            ) : (
              <span>
                <span
                  className={cn(
                    "font-semibold",
                    msg.id === myId ? "text-c-accent" : "text-c-text",
                  )}
                >
                  {msg.username}:{" "}
                </span>
                <span className="text-c-muted">{msg.value}</span>
              </span>
            )}
          </div>
        ))}
        {!compact && chatMessages.length === 0 && (
          <div className="text-c-muted text-[0.82rem] italic">No messages yet…</div>
        )}
        <div ref={chatEndRef} />
      </div>
      <div className="flex gap-2">
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              sendChat();
              onAfterSend?.();
            }
            e.stopPropagation();
          }}
          placeholder="chat…"
          className="bg-c-card border-c-muted/20 text-c-text w-full rounded-lg border px-3 py-1.75 text-[0.8rem] outline-none"
        />
        <button
          onClick={() => {
            sendChat();
            onAfterSend?.();
          }}
          className="border-c-muted/33 text-c-muted hover:text-c-text cursor-pointer rounded-lg border bg-transparent px-3 py-1.75 text-[0.78rem] whitespace-nowrap transition-colors"
        >
          send
        </button>
      </div>
    </div>
  );
}

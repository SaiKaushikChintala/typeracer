import type { RefObject } from "react";

export type Colors = {
  bg: string;
  text: string;
  muted: string;
  accent: string;
  error: string;
  card: string;
};

export type WordChar = { char: string; pos: number };

export type Player = {
  id: string;
  username: string;
  roomId: string;
  isReady: boolean;
  isPlaying: boolean;
  status: { wpm: number; progress: number; correctChars: number };
};

export type ChatMsg = {
  id: string;
  username: string;
  value: string;
  type: "notification" | "message";
  roomId?: string;
};

export type RacePhase = "lobby" | "waiting" | "countdown" | "racing" | "finished";

export type ChatCoreProps = {
  chatMessages: ChatMsg[];
  chatInput: string;
  setChatInput: (v: string) => void;
  sendChat: () => void;
  chatEndRef: RefObject<HTMLDivElement | null>;
  myId: string;
};

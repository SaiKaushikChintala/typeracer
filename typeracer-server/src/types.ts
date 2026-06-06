export type Player = {
  id: string;
  username: string;
  roomId: string;
  isReady: boolean;
  isPlaying: boolean;
  status: {
    wpm: number;
    progress: number;
    correctChars: number;
  };
};

export type Room = {
  toType: string;
  players: Player[];
  inGame: boolean;
  winner: string | null;
};

export type RoomState = Record<string, Room>;

export type PlayerRooms = Record<string, string[]>;

export type ChatMessage = {
  username: string;
  id: string;
  value: string;
  roomId: string;
};

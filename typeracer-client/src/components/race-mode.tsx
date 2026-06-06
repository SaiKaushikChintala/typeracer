import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { io, type Socket } from "socket.io-client";
import type { Player, ChatMsg, RacePhase } from "../lib/types";
import { calcWpm, countCorrect, buildDisplayWords } from "../lib/utils";
import RaceLobby from "./race-lobby";
import RaceWaiting from "./race-waiting";
import RaceCountdown from "./race-countdown";
import RaceRacing from "./race-racing";
import RaceFinished from "./race-finished";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:8080";
const RECONNECT_KEY = "typeracer_room";

function generateRoomId(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function getStoredNick(): string {
  return (
    localStorage.getItem("typeracer_nick") ||
    "player" + Math.floor(Math.random() * 9000 + 1000)
  );
}

function storeReconnectData(roomId: string, username: string) {
  sessionStorage.setItem(RECONNECT_KEY, JSON.stringify({ roomId, username }));
}

function clearReconnectData() {
  sessionStorage.removeItem(RECONNECT_KEY);
}

function getReconnectData(): { roomId: string; username: string } | null {
  try {
    const raw = sessionStorage.getItem(RECONNECT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function RaceMode({
  onBack,
  initialRoomCode,
}: {
  onBack?: () => void;
  initialRoomCode?: string;
}) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [myId, setMyId] = useState("");
  const [onlineCount, setOnlineCount] = useState(0);

  const [username, setUsername] = useState(getStoredNick);
  const [usernameInput, setUsernameInput] = useState(getStoredNick);

  const [phase, setPhase] = useState<RacePhase>("lobby");
  const [roomId, setRoomId] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [isSpectator, setIsSpectator] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [raceText, setRaceText] = useState("");
  const [winner, setWinner] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(5);
  const [joinInput, setJoinInput] = useState("");
  const [roomError, setRoomError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [typed, setTyped] = useState("");
  const [everWrong, setEverWrong] = useState<Set<number>>(new Set());
  const [startTime, setStartTime] = useState(0);

  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");

  const hiddenRef = useRef<HTMLInputElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const typedRef = useRef("");
  const raceTextRef = useRef("");
  const myIdRef = useRef("");
  const roomIdRef = useRef("");
  const usernameRef = useRef(username);
  const phaseRef = useRef<RacePhase>("lobby");
  const startTimeRef = useRef(0);
  const isSpectatorRef = useRef(false);
  const lastEmitRef = useRef(0);
  const initialRoomCodeRef = useRef(initialRoomCode);

  useEffect(() => {
    raceTextRef.current = raceText;
  }, [raceText]);
  useEffect(() => {
    myIdRef.current = myId;
  }, [myId]);
  useEffect(() => {
    roomIdRef.current = roomId;
  }, [roomId]);
  useEffect(() => {
    usernameRef.current = username;
  }, [username]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    startTimeRef.current = startTime;
  }, [startTime]);
  useEffect(() => {
    isSpectatorRef.current = isSpectator;
  }, [isSpectator]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    if (phase !== "racing") return;
    const id = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      setPlayers((prev) =>
        prev.map((p) => ({
          ...p,
          status: {
            ...p.status,
            wpm: calcWpm(p.status.correctChars, elapsed),
          },
        })),
      );
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (!wordsRef.current || phase !== "racing") return;
    const cursor =
      wordsRef.current.querySelector<HTMLElement>(".cursor-letter");
    if (!cursor) return;
    const cr = cursor.getBoundingClientRect();
    const wr = wordsRef.current.getBoundingClientRect();
    const relTop = cr.top - wr.top + wordsRef.current.scrollTop;
    wordsRef.current.scrollTop = Math.max(0, relTop - (cr.height || 38));
  }, [typed, phase]);

  useEffect(() => {
    const socket = io(SOCKET_URL, { autoConnect: false });
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      const id = socket.id || "";
      setMyId(id);
      myIdRef.current = id;
      socket.emit("get online users");

      const stored = getReconnectData();
      if (stored?.roomId) {
        const user = makePlayer(id, stored.username, stored.roomId);
        socket.emit("rejoin room", { roomId: stored.roomId, user });
      } else if (initialRoomCodeRef.current) {
        const user = makePlayer(
          id,
          usernameRef.current,
          initialRoomCodeRef.current,
        );
        socket.emit("join room", { roomId: initialRoomCodeRef.current, user });
        setRoomId(initialRoomCodeRef.current);
        roomIdRef.current = initialRoomCodeRef.current;
        setIsHost(false);
        setIsSpectator(false);
        isSpectatorRef.current = false;
        setPhase("waiting");
        phaseRef.current = "waiting";
      }
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
      const rid = roomIdRef.current;
      const uname = usernameRef.current;
      if (rid && !isSpectatorRef.current) {
        storeReconnectData(rid, uname);
      }
    });

    socket.on("online users", (count: number) => setOnlineCount(count));

    socket.on("create room success", (rid: string) => {
      setRoomError("");
      const user = {
        ...makePlayer(socket.id || "", usernameRef.current, rid),
        isReady: true,
      };
      socket.emit("join room", { roomId: rid, user });
      setRoomId(rid);
      roomIdRef.current = rid;
      setIsHost(true);
      setIsSpectator(false);
      isSpectatorRef.current = false;
      setPhase("waiting");
      phaseRef.current = "waiting";
    });

    socket.on("room already exist", () => {
      socket.emit("create room", generateRoomId(), "words");
    });

    socket.on("room update", (updatedPlayers: Player[]) => {
      setPlayers(updatedPlayers);
    });

    socket.on("words generated", (text: string) => {
      setRaceText(text);
      raceTextRef.current = text;
    });

    socket.on("start game", () => {
      setTyped("");
      typedRef.current = "";
      setEverWrong(new Set());
      setWinner(null);
      setPlayers((prev) =>
        prev.map((p) => ({
          ...p,
          isReady: false,
          status: { wpm: 0, progress: 0, correctChars: 0 },
        })),
      );
      setCountdown(5);
      setPhase("countdown");
      phaseRef.current = "countdown";
    });

    socket.on("countdown tick", (count: number) => {
      setCountdown(count);
    });

    socket.on("race start", () => {
      const now = Date.now();
      setStartTime(now);
      startTimeRef.current = now;
      setPhase("racing");
      phaseRef.current = "racing";
      if (!isSpectatorRef.current) {
        setTimeout(() => hiddenRef.current?.focus(), 80);
      }
    });

    socket.on("end game", (winnerId: string | undefined) => {
      if (!winnerId) return;
      setWinner(winnerId);
      setPhase("finished");
      phaseRef.current = "finished";
      clearReconnectData();
    });

    socket.on("room invalid", () => {
      setRoomError("Room not found. Check the code and try again.");
      setPhase("lobby");
      phaseRef.current = "lobby";
      clearReconnectData();
    });

    socket.on("room in game", () => {
      setRoomError(
        "That room is mid-race. Wait for the next one or watch as spectator.",
      );
      setPhase("lobby");
      phaseRef.current = "lobby";
    });

    socket.on("receive chat", (msg: ChatMsg) => {
      setChatMessages((prev) => [...prev, msg]);
    });

    socket.on(
      "rejoin success",
      ({
        inGame,
        players: rejoiningPlayers,
      }: {
        inGame: boolean;
        players: Player[];
      }) => {
        const stored = getReconnectData();
        if (!stored) return;
        setRoomId(stored.roomId);
        roomIdRef.current = stored.roomId;
        setIsHost(false);
        setIsSpectator(false);
        isSpectatorRef.current = false;
        setPlayers(rejoiningPlayers);
        setRoomError("");
        if (inGame) {
          const now = Date.now();
          setStartTime(now);
          startTimeRef.current = now;
          setPhase("racing");
          phaseRef.current = "racing";
          setTimeout(() => hiddenRef.current?.focus(), 80);
        } else {
          setPhase("waiting");
          phaseRef.current = "waiting";
        }
      },
    );

    socket.on("spectate success", ({ inGame }: { inGame: boolean }) => {
      setIsSpectator(true);
      isSpectatorRef.current = true;
      setIsHost(false);
      setRoomError("");
      if (inGame) {
        setPhase("racing");
        phaseRef.current = "racing";
      } else {
        setPhase("waiting");
        phaseRef.current = "waiting";
      }
    });

    socket.connect();

    return () => {
      const rid = roomIdRef.current;
      const uid = myIdRef.current;
      if (rid && uid && !isSpectatorRef.current) {
        socket.emit("leave room", makePlayer(uid, usernameRef.current, rid));
      }
      socket.disconnect();
    };
  }, []);

  function makePlayer(id: string, uname: string, rId: string): Player {
    return {
      id,
      username: uname,
      roomId: rId,
      isReady: false,
      isPlaying: false,
      status: { wpm: 0, progress: 0, correctChars: 0 },
    };
  }

  const createRoom = useCallback(() => {
    if (!socketRef.current || !isConnected) return;
    setRoomError("");
    socketRef.current.emit("create room", generateRoomId(), "words");
  }, [isConnected]);

  const joinRoom = useCallback(
    (rid: string) => {
      const code = rid.trim().toUpperCase();
      if (!socketRef.current || !isConnected || !code) return;
      setRoomError("");
      const user = makePlayer(myIdRef.current, usernameRef.current, code);
      socketRef.current.emit("join room", { roomId: code, user });
      setRoomId(code);
      roomIdRef.current = code;
      setIsHost(false);
      setIsSpectator(false);
      isSpectatorRef.current = false;
      setPhase("waiting");
      phaseRef.current = "waiting";
    },
    [isConnected],
  );

  const spectateRoom = useCallback(
    (rid: string) => {
      const code = rid.trim().toUpperCase();
      if (!socketRef.current || !isConnected || !code) return;
      setRoomError("");
      socketRef.current.emit("spectate room", {
        roomId: code,
        username: usernameRef.current,
      });
      setRoomId(code);
      roomIdRef.current = code;
      setIsHost(false);
    },
    [isConnected],
  );

  const setReadyState = useCallback((ready: boolean) => {
    if (!socketRef.current || !roomIdRef.current || !myIdRef.current) return;
    const user: Player = {
      id: myIdRef.current,
      username: usernameRef.current,
      roomId: roomIdRef.current,
      isReady: ready,
      isPlaying: false,
      status: { wpm: 0, progress: 0, correctChars: 0 },
    };
    socketRef.current.emit("room update", user);
  }, []);

  const startRace = useCallback(() => {
    if (!socketRef.current || !isHost) return;
    socketRef.current.emit("start game", roomIdRef.current);
  }, [isHost]);

  const leaveRoom = useCallback(() => {
    if (!socketRef.current) return;
    const rid = roomIdRef.current;
    const uid = myIdRef.current;
    if (rid && uid && !isSpectatorRef.current) {
      socketRef.current.emit(
        "leave room",
        makePlayer(uid, usernameRef.current, rid),
      );
    }
    clearReconnectData();
    setPhase("lobby");
    phaseRef.current = "lobby";
    setRoomId("");
    roomIdRef.current = "";
    setPlayers([]);
    setChatMessages([]);
    setWinner(null);
    setIsHost(false);
    setIsSpectator(false);
    isSpectatorRef.current = false;
    setTyped("");
    typedRef.current = "";
    setRaceText("");
    raceTextRef.current = "";
    setRoomError("");
  }, []);

  const handleRaceInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (phaseRef.current !== "racing" || isSpectatorRef.current) return;
      const val = e.target.value;
      const text = raceTextRef.current;
      if (val.length > text.length) return;

      const pos = val.length - 1;
      if (pos >= 0 && val[pos] !== text[pos]) {
        setEverWrong((prev) => {
          const s = new Set(prev);
          s.add(pos);
          return s;
        });
      }

      setTyped(val);
      typedRef.current = val;

      const correct = countCorrect(val, text);
      const elapsed = Date.now() - startTimeRef.current;
      const wpm = calcWpm(correct, elapsed);
      const progress =
        text.length > 0
          ? Math.min(100, Math.floor((correct / text.length) * 100))
          : 0;
      const isComplete = val.length >= text.length;

      const now = Date.now();
      if (
        (isComplete || now - lastEmitRef.current >= 100) &&
        socketRef.current &&
        roomIdRef.current &&
        myIdRef.current
      ) {
        lastEmitRef.current = now;
        const user: Player = {
          id: myIdRef.current,
          username: usernameRef.current,
          roomId: roomIdRef.current,
          isReady: true,
          isPlaying: true,
          status: { wpm, progress, correctChars: correct },
        };
        socketRef.current.emit("room update", user);
      }

      if (isComplete) {
        socketRef.current?.emit("end game", roomIdRef.current, "words");
      }
    },
    [],
  );

  const sendChat = useCallback(() => {
    const msg = chatInput.trim();
    if (!msg || !socketRef.current || !roomIdRef.current) return;
    socketRef.current.emit("send chat", {
      username: usernameRef.current,
      value: msg,
      roomId: roomIdRef.current,
      id: myIdRef.current,
    });
    setChatInput("");
  }, [chatInput]);

  const copyRoomCode = useCallback(() => {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [roomId]);

  const copyJoinLink = useCallback(() => {
    const link = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  }, [roomId]);

  const saveUsername = useCallback(() => {
    const name = usernameInput.trim() || "player";
    setUsername(name);
    usernameRef.current = name;
    localStorage.setItem("typeracer_nick", name);
  }, [usernameInput]);

  const displayWords = useMemo(() => buildDisplayWords(raceText), [raceText]);
  const cursorPos = typed.length;

  const chatProps = {
    chatMessages,
    chatInput,
    setChatInput,
    sendChat,
    chatEndRef,
    myId,
  };

  if (phase === "lobby")
    return (
      <RaceLobby
        isConnected={isConnected}
        onlineCount={onlineCount}
        username={username}
        usernameInput={usernameInput}
        setUsernameInput={setUsernameInput}
        saveUsername={saveUsername}
        createRoom={createRoom}
        joinInput={joinInput}
        setJoinInput={setJoinInput}
        joinRoom={joinRoom}
        spectateRoom={spectateRoom}
        roomError={roomError}
        onBack={onBack}
      />
    );

  if (phase === "waiting")
    return (
      <RaceWaiting
        roomId={roomId}
        isHost={isHost}
        isSpectator={isSpectator}
        players={players}
        myId={myId}
        onlineCount={onlineCount}
        copied={copied}
        copiedLink={copiedLink}
        copyRoomCode={copyRoomCode}
        copyJoinLink={copyJoinLink}
        leaveRoom={leaveRoom}
        setReadyState={setReadyState}
        startRace={startRace}
        chatProps={chatProps}
      />
    );

  if (phase === "countdown")
    return (
      <RaceCountdown
        countdown={countdown}
        isSpectator={isSpectator}
        players={players}
        myId={myId}
      />
    );

  if (phase === "racing")
    return (
      <RaceRacing
        players={players}
        myId={myId}
        isSpectator={isSpectator}
        hiddenRef={hiddenRef}
        wordsRef={wordsRef}
        typed={typed}
        handleRaceInput={handleRaceInput}
        displayWords={displayWords}
        cursorPos={cursorPos}
        everWrong={everWrong}
        chatProps={chatProps}
        phaseRef={phaseRef}
      />
    );

  if (phase === "finished")
    return (
      <RaceFinished
        players={players}
        myId={myId}
        winner={winner}
        isHost={isHost}
        isSpectator={isSpectator}
        startRace={startRace}
        leaveRoom={leaveRoom}
        chatProps={chatProps}
      />
    );

  return null;
}

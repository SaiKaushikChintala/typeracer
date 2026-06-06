import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { RoomState, PlayerRooms } from "./types";
import {
  createRoomHandler,
  joinRoomHandler,
  rejoinRoomHandler,
  spectateRoomHandler,
  leaveRoomHandler,
  updateRoomHandler,
} from "./handlers/room-handler";
import { startGameHandler, endGameHandler } from "./handlers/game-handler";
import { disconnectHandler } from "./handlers/disconnect-handler";

const PORT = process.env.PORT || 8080;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));

const server = http.createServer(app);

export const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

export const rooms: RoomState = {};
export const playerRooms: PlayerRooms = {};

let onlineCountTimer: ReturnType<typeof setTimeout> | null = null;
export function broadcastOnlineCount() {
  if (onlineCountTimer) clearTimeout(onlineCountTimer);
  onlineCountTimer = setTimeout(() => {
    io.to("public").emit("online users", io.sockets.sockets.size);
  }, 150);
}

io.on("connection", (socket) => {
  socket.join("public");

  broadcastOnlineCount();

  socket.on("get online users", () => {
    socket.emit("online users", io.sockets.sockets.size);
  });

  socket.on("send chat", ({ username, value, roomId, id }) => {
    io.to(roomId).emit("receive chat", {
      username,
      value,
      id,
      type: "message",
      roomId,
    });
  });

  disconnectHandler(socket);
  startGameHandler(socket);
  endGameHandler(socket);
  createRoomHandler(socket);
  joinRoomHandler(socket);
  rejoinRoomHandler(socket);
  spectateRoomHandler(socket);
  leaveRoomHandler(socket);
  updateRoomHandler(socket);
});

server.listen(PORT, () => {
  console.log(`Socket server running on port ${PORT}`);
});

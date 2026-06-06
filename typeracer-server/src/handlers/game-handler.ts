import { Socket } from "socket.io";
import { io, rooms } from "../index";
import { generateText, WordMode } from "../data/words";

export function startGameHandler(socket: Socket): void {
  socket.on("start game", (roomId: string) => {
    const room = rooms[roomId];
    if (!room) return;
    if (!socket.rooms.has(roomId)) return;
    if (room.players[0]?.id !== socket.id) return;

    room.inGame = true;
    io.in(roomId).emit("words generated", room.toType);
    io.in(roomId).emit("start game");

    let count = 5;
    io.in(roomId).emit("countdown tick", count);

    const interval = setInterval(() => {
      count--;
      if (!rooms[roomId]) {
        clearInterval(interval);
        return;
      }
      if (count > 0) {
        io.in(roomId).emit("countdown tick", count);
      } else {
        clearInterval(interval);
        io.in(roomId).emit("race start");
      }
    }, 1000);
  });
}

export function endGameHandler(socket: Socket): void {
  socket.on("end game", (roomId: string, mode: WordMode) => {
    const room = rooms[roomId];
    if (!room) return;
    if (!socket.rooms.has(roomId)) return;

    room.toType = generateText(mode);
    room.inGame = false;
    room.winner = socket.id;

    io.in(roomId).emit("end game", socket.id);
  });
}

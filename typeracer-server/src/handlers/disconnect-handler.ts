import { Socket } from "socket.io";
import { io, playerRooms, rooms, broadcastOnlineCount } from "../index";

export function disconnectHandler(socket: Socket): void {
  socket.on("disconnect", () => {
    broadcastOnlineCount();

    const roomIds = playerRooms[socket.id];
    if (!roomIds) return;

    roomIds.forEach((roomId) => {
      const room = rooms[roomId];
      if (!room) return;

      const leaving = room.players.find((p) => p.id === socket.id);
      room.players = room.players.filter((p) => p.id !== socket.id);

      if (leaving) {
        io.in(roomId).emit("receive chat", {
          username: leaving.username,
          value: "left",
          id: leaving.id,
          type: "notification",
        });
      }

      io.in(roomId).emit("room update", room.players);

      if (room.players.length === 0) {
        delete rooms[roomId];
      }
    });

    delete playerRooms[socket.id];
  });
}

import { Socket } from "socket.io";
import { io, playerRooms, rooms } from "../index";
import { generateText, WordMode } from "../data/words";
import { Player } from "../types";

export function createRoomHandler(socket: Socket): void {
  socket.on("create room", (roomId: string, mode: WordMode) => {
    if (io.sockets.adapter.rooms.get(roomId)) {
      socket.emit("room already exist");
      return;
    }

    rooms[roomId] = {
      toType: generateText(mode),
      players: [],
      inGame: false,
      winner: null,
    };

    socket.emit("words generated", rooms[roomId].toType);
    socket.emit("create room success", roomId);
  });
}

export function joinRoomHandler(socket: Socket): void {
  socket.on(
    "join room",
    ({ roomId, user }: { roomId: string; user: Player }) => {
      socket.emit("end game");

      const room = rooms[roomId];
      if (!room) {
        socket.emit("room invalid");
        return;
      }
      if (room.inGame) {
        socket.emit("room in game");
        return;
      }

      room.players = [...room.players, user];
      playerRooms[socket.id] = [roomId];

      socket.join(roomId);
      socket.emit("words generated", room.toType);
      io.in(roomId).emit("room update", room.players);
      io.in(roomId).emit("receive chat", {
        username: user.username,
        value: "joined",
        id: user.id,
        type: "notification",
      });
    },
  );
}

export function rejoinRoomHandler(socket: Socket): void {
  socket.on(
    "rejoin room",
    ({ roomId, user }: { roomId: string; user: Player }) => {
      const room = rooms[roomId];
      if (!room) {
        socket.emit("room invalid");
        return;
      }

      const updatedUser = { ...user, id: socket.id };
      const existingIdx = room.players.findIndex(
        (p) => p.username === user.username,
      );
      if (existingIdx >= 0) {
        room.players[existingIdx] = updatedUser;
      } else {
        room.players.push(updatedUser);
      }

      playerRooms[socket.id] = [roomId];
      socket.join(roomId);
      socket.emit("words generated", room.toType);
      socket.emit("rejoin success", {
        inGame: room.inGame,
        players: room.players,
      });
      io.in(roomId).emit("room update", room.players);
      io.in(roomId).emit("receive chat", {
        username: user.username,
        value: "reconnected",
        id: socket.id,
        type: "notification",
      });
    },
  );
}

export function spectateRoomHandler(socket: Socket): void {
  socket.on(
    "spectate room",
    ({ roomId, username }: { roomId: string; username: string }) => {
      const room = rooms[roomId];
      if (!room) {
        socket.emit("room invalid");
        return;
      }

      socket.join(roomId);
      socket.emit("words generated", room.toType);
      socket.emit("room update", room.players);
      socket.emit("spectate success", { inGame: room.inGame });
      io.in(roomId).emit("receive chat", {
        username,
        value: "is watching",
        id: socket.id,
        type: "notification",
      });
    },
  );
}

export function leaveRoomHandler(socket: Socket): void {
  socket.on("leave room", (user: Player) => {
    const { roomId } = user;
    const room = rooms[roomId];
    if (!room) return;

    const leaving = room.players.find((p) => p.id === user.id);
    room.players = room.players.filter((p) => p.id !== user.id);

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
}

export function updateRoomHandler(socket: Socket): void {
  socket.on("room update", (user: Player) => {
    const { roomId } = user;
    const room = rooms[roomId];
    if (!room) return;

    room.players = room.players.map((p) => (p.id === user.id ? user : p));
    io.in(roomId).emit("room update", room.players);
  });
}

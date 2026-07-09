/**
 * Crease Multiplayer Server
 * Runs SEPARATELY from the Next.js app (Vercel is serverless and can't
 * hold long-lived WebSocket connections). Deploy this to a small
 * always-on host (Render, Railway, Fly.io, a VPS) and point
 * NEXT_PUBLIC_MULTIPLAYER_URL at it.
 *
 * Run locally:  npm install && npm start   (inside /server)
 */

const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
app.use(cors());
app.get("/health", (_req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// roomCode -> { players: Map<socketId, player>, isPrivate, settings }
const rooms = new Map();

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 5; i++)
    code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function serializeRoom(roomCode, room) {
  return {
    roomCode,
    isPrivate: room.isPrivate,
    settings: room.settings,
    players: Array.from(room.players.entries()).map(([id, player]) => ({
      id,
      ...player,
    })),
    spectators: room.spectators.size,
  };
}

function emitRoomState(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  io.to(roomCode).emit("room-updated", serializeRoom(roomCode, room));
}

io.on("connection", (socket) => {
  let currentRoom = null;

  socket.on(
    "create-room",
    ({ name, isPrivate = true, teamId, lineup, settings }, callback) => {
      const roomCode = generateRoomCode();
      rooms.set(roomCode, {
        players: new Map([
          [
            socket.id,
            {
              name,
              ready: false,
              isBatting: true,
              role: "host",
              teamId,
              lineup,
            },
          ],
        ]),
        isPrivate,
        spectators: new Set(),
        settings: {
          overs: 2,
          stadium: "Mumbai Night",
          ballType: "white",
          ...(settings || {}),
        },
      });
      socket.join(roomCode);
      currentRoom = roomCode;
      const room = rooms.get(roomCode);
      callback?.({ roomCode, room: serializeRoom(roomCode, room) });
      emitRoomState(roomCode);
    },
  );

  socket.on(
    "join-room",
    ({ roomCode, name, spectate = false, teamId, lineup }, callback) => {
      const room = rooms.get(roomCode);
      if (!room) return callback?.({ error: "Room not found" });

      if (spectate) {
        room.spectators.add(socket.id);
        socket.join(roomCode);
        currentRoom = roomCode;
        socket.to(roomCode).emit("spectator-joined", { id: socket.id, name });
        return callback?.({ ok: true, spectator: true });
      }

      if (room.players.size >= 2) return callback?.({ error: "Room full" });

      room.players.set(socket.id, {
        name,
        ready: false,
        isBatting: false,
        role: "guest",
        teamId,
        lineup,
      });
      socket.join(roomCode);
      currentRoom = roomCode;

      callback?.({ ok: true, room: serializeRoom(roomCode, room) });
      emitRoomState(roomCode);
    },
  );

  socket.on("update-selection", ({ teamId, lineup, settings }, callback) => {
    if (!currentRoom) return callback?.({ error: "Not in a room" });
    const room = rooms.get(currentRoom);
    if (!room) return callback?.({ error: "Room not found" });

    const player = room.players.get(socket.id);
    if (player) {
      if (teamId) player.teamId = teamId;
      if (lineup) player.lineup = lineup;
      player.ready = false;
    }

    if (settings) {
      room.settings = { ...room.settings, ...settings };
      room.players.forEach((p) => {
        p.ready = false;
      });
    }

    const state = serializeRoom(currentRoom, room);
    emitRoomState(currentRoom);
    callback?.({ ok: true, room: state });
  });

  socket.on("ready", () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    const player = room?.players.get(socket.id);
    if (player) player.ready = true;
    emitRoomState(currentRoom);

    const allReady =
      room.players.size === 2 &&
      Array.from(room.players.values()).every((p) => p.ready);

    if (allReady) {
      io.to(currentRoom).emit("match-start", { serverTime: Date.now() });
    }
  });

  // Relay swing telemetry with server timestamp for latency compensation
  socket.on("swing-event", (payload) => {
    if (!currentRoom) return;
    socket.to(currentRoom).emit("opponent-swing", {
      ...payload,
      serverTime: Date.now(),
    });
  });

  socket.on("delivery-event", (payload) => {
    if (!currentRoom) return;
    socket.to(currentRoom).emit("delivery", {
      ...payload,
      serverTime: Date.now(),
    });
  });

  socket.on("outcome-event", (payload) => {
    if (!currentRoom) return;
    io.to(currentRoom).emit("outcome-broadcast", payload);
  });

  socket.on("disconnect", () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    room.players.delete(socket.id);
    room.spectators.delete(socket.id);
    io.to(currentRoom).emit("player-left", { id: socket.id });
    if (room.players.size === 0 && room.spectators.size === 0) {
      rooms.delete(currentRoom);
    } else {
      emitRoomState(currentRoom);
    }
  });
});

const PORT = process.env.PORT || 4001;
server.listen(PORT, () => {
  console.log(`Crease multiplayer server listening on :${PORT}`);
});

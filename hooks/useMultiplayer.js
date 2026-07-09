"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

function getServerUrl() {
  if (process.env.NEXT_PUBLIC_MULTIPLAYER_URL) {
    return process.env.NEXT_PUBLIC_MULTIPLAYER_URL;
  }
  if (typeof window === "undefined") return "http://localhost:4001";
  return `${window.location.protocol}//${window.location.hostname}:4001`;
}

/**
 * useMultiplayer
 * Thin wrapper around socket.io-client for room-based 1v1 matches
 * and spectator mode. The underlying server is a standalone Node
 * process (see /server) since Vercel's serverless functions can't
 * hold persistent WebSocket connections.
 */
export function useMultiplayer() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [roomCode, setRoomCode] = useState(null);
  const [players, setPlayers] = useState([]);
  const [room, setRoom] = useState(null);
  const [matchStarted, setMatchStarted] = useState(false);
  const [latencyMs, setLatencyMs] = useState(null);

  useEffect(() => {
    const socket = io(getServerUrl(), {
      transports: ["websocket"],
      autoConnect: true,
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("room-updated", (nextRoom) => {
      setRoom(nextRoom);
      setRoomCode(nextRoom.roomCode);
      setPlayers(nextRoom.players || []);
    });
    socket.on("player-joined", ({ players }) => setPlayers(players));
    socket.on("match-start", ({ serverTime }) => {
      setLatencyMs(Date.now() - serverTime);
      setMatchStarted(true);
    });

    return () => socket.disconnect();
  }, []);

  const createRoom = useCallback((payload) => {
    return new Promise((resolve) => {
      if (!socketRef.current?.connected) {
        resolve({ error: "Match server is offline" });
        return;
      }
      socketRef.current.emit("create-room", payload, (res) => {
        if (res?.roomCode) setRoomCode(res.roomCode);
        if (res?.room) {
          setRoom(res.room);
          setPlayers(res.room.players || []);
        }
        resolve(res);
      });
    });
  }, []);

  const joinRoom = useCallback((payload) => {
    return new Promise((resolve) => {
      if (!socketRef.current?.connected) {
        resolve({ error: "Match server is offline" });
        return;
      }
      socketRef.current.emit("join-room", payload, (res) => {
        if (res?.ok) setRoomCode(payload.roomCode);
        if (res?.room) {
          setRoom(res.room);
          setPlayers(res.room.players || []);
        }
        resolve(res);
      });
    });
  }, []);

  const updateSelection = useCallback((payload) => {
    return new Promise((resolve) => {
      if (!socketRef.current?.connected) {
        resolve({ error: "Match server is offline" });
        return;
      }
      socketRef.current.emit("update-selection", payload, (res) => {
        if (res?.room) {
          setRoom(res.room);
          setPlayers(res.room.players || []);
        }
        resolve(res);
      });
    });
  }, []);

  const markReady = useCallback(() => {
    socketRef.current?.emit("ready");
  }, []);

  const broadcastSwing = useCallback((payload) => {
    socketRef.current?.emit("swing-event", payload);
  }, []);

  const broadcastOutcome = useCallback((payload) => {
    socketRef.current?.emit("outcome-event", payload);
  }, []);

  const onOpponentSwing = useCallback((cb) => {
    socketRef.current?.on("opponent-swing", cb);
    return () => socketRef.current?.off("opponent-swing", cb);
  }, []);

  const onOutcomeBroadcast = useCallback((cb) => {
    socketRef.current?.on("outcome-broadcast", cb);
    return () => socketRef.current?.off("outcome-broadcast", cb);
  }, []);

  return {
    connected,
    roomCode,
    room,
    players,
    matchStarted,
    latencyMs,
    createRoom,
    joinRoom,
    updateSelection,
    markReady,
    broadcastSwing,
    broadcastOutcome,
    onOpponentSwing,
    onOutcomeBroadcast,
  };
}

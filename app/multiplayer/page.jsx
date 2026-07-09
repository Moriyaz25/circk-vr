"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMultiplayer } from "@/hooks/useMultiplayer";
import {
  DEFAULT_MATCH_SETTINGS,
  INTERNATIONAL_TEAMS,
  getTeamById,
} from "@/lib/teams";
import { useMatchStore } from "@/store/matchStore";
import { useSettingsStore } from "@/store/settingsStore";

const STADIUMS = [
  "Mumbai Night",
  "Melbourne Day",
  "Lahore Evening",
  "London Cloudy",
];

export default function MultiplayerPage() {
  const router = useRouter();
  const {
    connected,
    roomCode,
    room,
    players,
    matchStarted,
    createRoom,
    joinRoom,
    updateSelection,
    markReady,
  } = useMultiplayer();

  const {
    applyRoomState,
    setHomeTeam,
    setAwayTeam,
    setHomeLineup,
    setAwayLineup,
    setSettings,
  } = useMatchStore();
  const setControlMode = useSettingsStore((s) => s.setControlMode);

  const [name, setName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [localTeamId, setLocalTeamId] = useState(INTERNATIONAL_TEAMS[0].id);
  const [opponentTeamId, setOpponentTeamId] = useState(
    INTERNATIONAL_TEAMS[1].id,
  );
  const [settingsDraft, setSettingsDraft] = useState(DEFAULT_MATCH_SETTINGS);
  const [error, setError] = useState(null);

  const localTeam = useMemo(() => getTeamById(localTeamId), [localTeamId]);
  const opponentTeam = useMemo(
    () => getTeamById(opponentTeamId),
    [opponentTeamId],
  );
  const hostPlayer = players[0];
  const guestPlayer = players[1];
  const isInRoom = Boolean(roomCode);

  useEffect(() => {
    if (!room) return;
    applyRoomState(room);
    const me = room.players?.find(
      (player) => player.name === (name || "Player"),
    );
    if (me?.teamId) setLocalTeamId(me.teamId);
  }, [applyRoomState, name, room]);

  useEffect(() => {
    if (matchStarted) router.push("/game");
  }, [matchStarted, router]);

  async function handleCreate() {
    setError(null);
    setHomeTeam(localTeam);
    setHomeLineup(localTeam.players);
    setSettings(settingsDraft);
    const res = await createRoom({
      name: name || "Player 1",
      isPrivate: true,
      teamId: localTeam.id,
      lineup: localTeam.players,
      settings: settingsDraft,
    });
    if (res?.error) setError(res.error);
    if (res?.room) applyRoomState(res.room);
  }

  async function handleJoin() {
    setError(null);
    const cleanCode = joinCode.trim().toUpperCase();
    if (!cleanCode) {
      setError("Enter a room code first.");
      return;
    }
    setAwayTeam(localTeam);
    setAwayLineup(localTeam.players);
    const res = await joinRoom({
      roomCode: cleanCode,
      name: name || "Player 2",
      teamId: localTeam.id,
      lineup: localTeam.players,
    });
    if (res?.error) setError(res.error);
    if (res?.room) applyRoomState(res.room);
  }

  async function handleTeamChange(teamId) {
    const team = getTeamById(teamId);
    setLocalTeamId(team.id);
    if (!isInRoom) return;
    const res = await updateSelection({
      teamId: team.id,
      lineup: team.players,
    });
    if (res?.error) setError(res.error);
    if (res?.room) applyRoomState(res.room);
  }

  async function handleSettingsChange(next) {
    const merged = { ...settingsDraft, ...next };
    setSettingsDraft(merged);
    setSettings(merged);
    if (!isInRoom) return;
    const res = await updateSelection({ settings: merged });
    if (res?.error) setError(res.error);
    if (res?.room) applyRoomState(res.room);
  }

  function openLocalPractice() {
    setHomeTeam(localTeam);
    setAwayTeam(opponentTeam);
    setHomeLineup(localTeam.players);
    setAwayLineup(opponentTeam.players);
    setSettings(settingsDraft);
    setControlMode("desktop");
    router.push("/game");
  }

  return (
    <main className="min-h-screen bg-pitch-950 px-4 py-6 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="font-body text-xs uppercase tracking-widest text-white/50"
        >
          Back
        </Link>
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-4xl text-shimmer">Match Lobby</h1>
            <p className="mt-1 font-body text-xs text-white/50">
              {connected
                ? "Server online"
                : "Start the /server Socket.IO backend for online 1v1"}
            </p>
          </div>
          {roomCode && (
            <div className="glass-panel rounded-xl px-4 py-3">
              <div className="font-body text-[10px] uppercase tracking-widest text-white/50">
                Room Code
              </div>
              <div className="font-mono text-2xl tracking-widest">
                {roomCode}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="glass-panel rounded-2xl p-4">
            <div className="grid gap-4 md:grid-cols-2">
              <TeamPanel
                label={roomCode ? "Your XI" : "Player 1"}
                player={hostPlayer}
                selectedTeamId={localTeamId}
                onTeamChange={handleTeamChange}
              />
              <TeamPanel
                label={roomCode ? "Opponent XI" : "Player 2"}
                player={guestPlayer}
                selectedTeamId={
                  roomCode
                    ? guestPlayer?.teamId || opponentTeamId
                    : opponentTeamId
                }
                onTeamChange={(teamId) => {
                  const team = getTeamById(teamId);
                  setOpponentTeamId(team.id);
                  setAwayTeam(team);
                  setAwayLineup(team.players);
                }}
                locked={Boolean(roomCode)}
              />
            </div>
          </section>

          <aside className="space-y-4">
            <section className="glass-panel rounded-2xl p-4">
              <h2 className="font-display text-xl text-flood-400">Players</h2>
              <input
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-4 w-full rounded-xl bg-white/10 px-4 py-3 font-body text-sm outline-none placeholder:text-white/40"
              />

              {!roomCode && (
                <div className="mt-3 space-y-3">
                  <button
                    onClick={handleCreate}
                    className="w-full rounded-xl bg-flood-500 py-3 font-display text-black"
                  >
                    Create Private Room
                  </button>
                  <div className="flex gap-2">
                    <input
                      placeholder="Room code"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl bg-white/10 px-4 py-3 font-mono text-sm uppercase outline-none placeholder:text-white/40"
                    />
                    <button
                      onClick={handleJoin}
                      className="rounded-xl bg-white/10 px-5 py-3 font-body text-sm"
                    >
                      Join
                    </button>
                  </div>
                  <button
                    onClick={openLocalPractice}
                    className="w-full rounded-xl bg-white/10 py-3 font-body text-sm"
                  >
                    Local Desktop Match
                  </button>
                </div>
              )}

              {roomCode && (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2 font-body text-xs">
                    <PlayerSlot label="Host" player={hostPlayer} />
                    <PlayerSlot label="Guest" player={guestPlayer} />
                  </div>
                  <button
                    onClick={markReady}
                    disabled={players.length < 2}
                    className="w-full rounded-xl bg-flood-500 py-3 font-display text-black disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Ready
                  </button>
                </div>
              )}

              {error && (
                <p className="mt-3 font-body text-xs text-ball-500">{error}</p>
              )}
            </section>

            <section className="glass-panel rounded-2xl p-4">
              <h2 className="font-display text-xl text-flood-400">
                Match Rules
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[1, 2, 5].map((overs) => (
                  <button
                    key={overs}
                    onClick={() => handleSettingsChange({ overs })}
                    className={`rounded-xl py-2 text-xs uppercase tracking-wide ${
                      settingsDraft.overs === overs
                        ? "bg-flood-500 text-black"
                        : "bg-white/10"
                    }`}
                  >
                    {overs} over{overs === 1 ? "" : "s"}
                  </button>
                ))}
              </div>
              <select
                value={settingsDraft.stadium}
                onChange={(e) =>
                  handleSettingsChange({ stadium: e.target.value })
                }
                className="mt-3 w-full rounded-xl bg-white/10 px-4 py-3 font-body text-sm outline-none"
              >
                {STADIUMS.map((stadium) => (
                  <option key={stadium} className="bg-pitch-950">
                    {stadium}
                  </option>
                ))}
              </select>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {["white", "red"].map((ballType) => (
                  <button
                    key={ballType}
                    onClick={() => handleSettingsChange({ ballType })}
                    className={`rounded-xl py-2 text-xs uppercase tracking-wide ${
                      settingsDraft.ballType === ballType
                        ? "bg-flood-500 text-black"
                        : "bg-white/10"
                    }`}
                  >
                    {ballType} ball
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function TeamPanel({
  label,
  player,
  selectedTeamId,
  onTeamChange,
  locked = false,
}) {
  const selectedTeam = getTeamById(selectedTeamId);
  const lineup = player?.lineup || selectedTeam.players;

  return (
    <div className="rounded-xl bg-black/20 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="font-body text-[10px] uppercase tracking-widest text-white/40">
            {label}
          </div>
          <div className="font-display text-2xl">{selectedTeam.shortName}</div>
        </div>
        <div className="flex gap-1">
          {selectedTeam.colors.map((color) => (
            <span
              key={color}
              className="h-8 w-8 rounded-full border border-white/20"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <select
        value={selectedTeam.id}
        onChange={(e) => onTeamChange(e.target.value)}
        disabled={locked}
        className="mt-3 w-full rounded-xl bg-white/10 px-3 py-2 font-body text-sm outline-none disabled:opacity-60"
      >
        {INTERNATIONAL_TEAMS.map((team) => (
          <option key={team.id} value={team.id} className="bg-pitch-950">
            {team.name}
          </option>
        ))}
      </select>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {Object.entries(selectedTeam.strength).map(([key, value]) => (
          <div key={key} className="rounded-lg bg-white/5 px-2 py-2">
            <div className="font-body text-[9px] uppercase text-white/40">
              {key}
            </div>
            <div className="font-mono text-sm">{value}</div>
          </div>
        ))}
      </div>

      <ol className="mt-3 grid grid-cols-1 gap-1 font-body text-xs text-white/70 sm:grid-cols-2">
        {lineup.map((cricketer, index) => (
          <li
            key={`${cricketer}-${index}`}
            className="rounded-md bg-white/5 px-2 py-1"
          >
            <span className="mr-2 font-mono text-white/35">
              {String(index + 1).padStart(2, "0")}
            </span>
            {cricketer}
          </li>
        ))}
      </ol>
    </div>
  );
}

function PlayerSlot({ label, player }) {
  return (
    <div className="rounded-xl bg-white/5 px-3 py-2">
      <div className="text-[10px] uppercase tracking-widest text-white/35">
        {label}
      </div>
      <div className="mt-1 truncate">{player?.name || "Waiting"}</div>
      <div className={player?.ready ? "text-flood-400" : "text-white/35"}>
        {player?.ready ? "Ready" : "Not ready"}
      </div>
    </div>
  );
}

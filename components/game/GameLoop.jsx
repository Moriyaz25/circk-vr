"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Bat } from "./Bat";
import { Ball } from "./Ball";
import { Bowler } from "./Bowler";
import { Stumps } from "./Stumps";
import { useGameStore } from "@/store/gameStore";
import { useSettingsStore } from "@/store/settingsStore";
import { usePlayerStore } from "@/store/playerStore";
import { BowlingAI } from "@/lib/bowlingAI";
import { classifyShot } from "@/lib/shotClassifier";
import {
  buildBallPath,
  computeFlightDurationMs,
} from "@/game/physics/ballTrajectory";
import { playSound } from "@/lib/soundManager";
import { vibrate } from "@/lib/haptics";

const aiInstance = new BowlingAI("medium");

export function GameLoop() {
  const batRef = useRef();
  const ballRef = useRef();
  const flightState = useRef({
    active: false,
    startTime: 0,
    durationMs: 1200,
    delivery: null,
    path: null,
    resolved: false,
    bounceCuePlayed: false,
    rushCuePlayed: false,
    swingCuePlayed: false,
  });

  const [running, setRunning] = useState(false);
  const [ballVisible, setBallVisible] = useState(false);
  const [currentPath, setCurrentPath] = useState(null);

  const phase = useGameStore((s) => s.phase);
  const difficulty = useGameStore((s) => s.difficulty);
  const setPhase = useGameStore((s) => s.setPhase);
  const startDelivery = useGameStore((s) => s.startDelivery);
  const registerBallReleased = useGameStore((s) => s.registerBallReleased);
  const registerOutcome = useGameStore((s) => s.registerOutcome);
  const resetForNextDelivery = useGameStore((s) => s.resetForNextDelivery);

  const soundEnabled = useSettingsStore((s) => s.soundEnabled);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const recordDelivery = usePlayerStore((s) => s.recordDelivery);
  const unlockAchievement = usePlayerStore((s) => s.unlockAchievement);

  useEffect(() => {
    aiInstance.setDifficulty(difficulty);
  }, [difficulty]);

  // Kick off a new delivery whenever we return to idle
  useEffect(() => {
    if (phase !== "idle") return;
    const timeout = setTimeout(() => {
      setRunning(true);
      startDelivery();
    }, 900);
    return () => clearTimeout(timeout);
  }, [phase, startDelivery]);

  // Bowler finishes run-up -> release the ball
  useEffect(() => {
    if (phase !== "run-up") return;
    const runUpDuration = 1400;
    const timeout = setTimeout(() => {
      setRunning(false);
      const delivery = aiInstance.nextDelivery();
      const path = buildBallPath(delivery);
      const durationMs = computeFlightDurationMs(delivery.paceKph);

      flightState.current = {
        active: true,
        startTime: performance.now(),
        durationMs,
        delivery,
        path,
        resolved: false,
        bounceCuePlayed: false,
        rushCuePlayed: false,
        swingCuePlayed: false,
      };
      setCurrentPath(path);
      setBallVisible(true);
      batRef.current?.resetTracker();
      playSound("delivery", { enabled: soundEnabled });
      registerBallReleased();
    }, runUpDuration);
    return () => clearTimeout(timeout);
  }, [phase, registerBallReleased, soundEnabled]);

  useFrame(() => {
    const fs = flightState.current;
    if (!fs.active || fs.resolved) return;

    const elapsed = performance.now() - fs.startTime;
    const t = Math.min(elapsed / fs.durationMs, 1);
    ballRef.current?.setProgress(t);

    if (t >= 0.55 && !fs.bounceCuePlayed) {
      fs.bounceCuePlayed = true;
      playSound("bounce", { enabled: soundEnabled });
    }

    if (t >= 0.82 && !fs.rushCuePlayed) {
      fs.rushCuePlayed = true;
      playSound("ballRush", { enabled: soundEnabled });
    }

    const liveSwing = batRef.current?.getSwingMetrics();
    if (
      liveSwing &&
      !fs.swingCuePlayed &&
      liveSwing.phase === "forward-swing" &&
      liveSwing.swingSpeed > 2.8
    ) {
      fs.swingCuePlayed = true;
      playSound("batSwing", { enabled: soundEnabled });
      vibrate("edge", { enabled: hapticsEnabled });
    }

    // Contact window: ball reaches the batsman's crease z-plane around t in [0.92, 1.0]
    if (t >= 0.84 && !fs.resolved) {
      const swing = liveSwing;
      const isSwinging =
        swing &&
        (swing.phase === "forward-swing" || swing.phase === "follow-through") &&
        swing.swingSpeed > 2.8;

      if (t >= 1 || isSwinging) {
        fs.resolved = true;
        resolveImpact(fs, isSwinging, swing);
      }
    }
  });

  function resolveImpact(fs, isSwinging, swing) {
    fs.active = false;
    const { delivery } = fs;

    if (!isSwinging) {
      // Player never swung in time
      finalizeOutcome(
        { type: "miss", shot: "no-shot", runs: 0, quality: 0 },
        delivery,
      );
      return;
    }

    const peak = batRef.current?.getPeakProfile();
    const idealContactTime = fs.startTime + fs.durationMs;
    const contactMoment = peak?.peakAt || performance.now();
    const timingOffsetMs = contactMoment - idealContactTime;

    // Contact offset derived from swing angle deviation (simulated sweet-spot precision)
    const contactOffset = THREE.MathUtils.clamp(
      (swing.swingAngle || 0) / 200,
      -0.12,
      0.12,
    );

    const outcome = classifyShot({
      timingOffsetMs,
      contactOffset,
      swingSpeed: Math.max(peak?.peakSpeed ?? 0, swing.swingSpeed),
      swingAngle: swing.swingAngle,
      swingDirection: swing.swingDirection,
      ballLine: delivery.line,
      ballLength: delivery.length,
    });

    aiInstance.recordOutcome({
      line: delivery.line,
      length: delivery.length,
      quality: outcome.quality,
      wasMiss: outcome.type === "miss",
    });

    finalizeOutcome(outcome, delivery);
  }

  function finalizeOutcome(outcome, delivery) {
    setBallVisible(false);
    setCurrentPath(null);

    registerOutcome(outcome);
    recordDelivery({
      runs: outcome.runs || 0,
      isBoundary: !!outcome.isBoundary,
      isSix: !!outcome.isSix,
      isWicket: outcome.type === "wicket",
    });

    // Sound + haptic feedback
    if (outcome.type === "miss") {
      playSound("uiClick", { enabled: soundEnabled });
      playSound("crowdGroan", { enabled: soundEnabled });
      vibrate("miss", { enabled: hapticsEnabled });
    } else if (outcome.type === "wicket") {
      playSound("appeal", { enabled: soundEnabled });
      vibrate("wicket", { enabled: hapticsEnabled });
    } else if (outcome.shot?.includes("edge")) {
      playSound("edge", { enabled: soundEnabled });
      vibrate("edge", { enabled: hapticsEnabled });
    } else if (outcome.isSix) {
      playSound("crowdCheer", { enabled: soundEnabled });
      vibrate("six", { enabled: hapticsEnabled });
      unlockAchievement("first-six");
    } else if (outcome.isBoundary) {
      playSound("crowdCheer", { enabled: soundEnabled });
      vibrate("boundary", { enabled: hapticsEnabled });
      unlockAchievement("first-boundary");
    } else if (outcome.timing === "perfect") {
      playSound("batHit", { enabled: soundEnabled });
      vibrate("perfectHit", { enabled: hapticsEnabled });
      unlockAchievement("perfect-timing");
    } else {
      playSound("batHit", { enabled: soundEnabled });
    }

    setTimeout(() => {
      resetForNextDelivery();
    }, 1800);
  }

  return (
    <>
      <Bowler running={running} />
      <Bat ref={batRef} />
      <Ball ref={ballRef} path={currentPath} visible={ballVisible} />
      <Stumps position={[0, 0, 0.3]} onHit={() => {}} />
    </>
  );
}

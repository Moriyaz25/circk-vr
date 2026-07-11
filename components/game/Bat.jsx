"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import * as THREE from "three";
import { useDeviceMotion } from "@/hooks/useDeviceMotion";
import { SwingTracker } from "@/lib/swingAnalysis";
import { useSettingsStore } from "@/store/settingsStore";

/**
 * Bat
 * Reads live gyroscope samples every frame (no React re-render cost)
 * and rotates/positions the bat mesh accordingly. Exposes swing
 * telemetry to the parent via a ref so GameLoop can resolve impact
 * without prop-drilling per-frame state through React.
 */
export const Bat = forwardRef(function Bat(_props, ref) {
  const groupRef = useRef();
  const rigidRef = useRef();
  const trackerRef = useRef(null);
  const sensitivity = useSettingsStore((s) => s.sensitivity);
  const controlMode = useSettingsStore((s) => s.controlMode);
  const { getLive } = useDeviceMotion({ enabled: controlMode === "gyro" });

  const mouseSwingRef = useRef({ active: false, x: 0, y: 0 });
  const keyboardRef = useRef({
    swinging: false,
    direction: 0,
    loft: 0,
    power: 0,
  });

  useEffect(() => {
    trackerRef.current = new SwingTracker({ sensitivity });
  }, [sensitivity]);

  useEffect(() => {
    if (controlMode !== "mouse" && controlMode !== "desktop") return;
    const handleMove = (e) => {
      if (!mouseSwingRef.current.active) return;
      mouseSwingRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouseSwingRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const handleDown = () => (mouseSwingRef.current.active = true);
    const handleUp = () => (mouseSwingRef.current.active = false);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mousedown", handleDown);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [controlMode]);

  useEffect(() => {
    if (controlMode !== "desktop") return;

    const pressed = new Set();
    const updateKeyboard = () => {
      const left = pressed.has("KeyA") || pressed.has("ArrowLeft");
      const right = pressed.has("KeyD") || pressed.has("ArrowRight");
      const loft = pressed.has("KeyW") || pressed.has("ArrowUp");
      const defend = pressed.has("KeyS") || pressed.has("ArrowDown");
      const power =
        pressed.has("ShiftLeft") || pressed.has("ShiftRight") ? 1.35 : 1;
      keyboardRef.current.direction =
        left && !right ? -1 : right && !left ? 1 : 0;
      keyboardRef.current.loft = loft && !defend ? -1 : defend && !loft ? 1 : 0;
      keyboardRef.current.power = power;
      keyboardRef.current.swinging =
        pressed.has("Space") || pressed.has("Enter");
    };

    const handleKeyDown = (event) => {
      if (
        [
          "Space",
          "Enter",
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
        ].includes(event.code)
      ) {
        event.preventDefault();
      }
      pressed.add(event.code);
      updateKeyboard();
    };
    const handleKeyUp = (event) => {
      pressed.delete(event.code);
      updateKeyboard();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      keyboardRef.current = {
        swinging: false,
        direction: 0,
        loft: 0,
        power: 0,
      };
    };
  }, [controlMode]);

  useEffect(() => {
    const reset = () => {
      keyboardRef.current = {
        swinging: false,
        direction: 0,
        loft: 0,
        power: 1,
      };
    };
    const handleControl = (event) => {
      const detail = event.detail || {};
      keyboardRef.current = {
        swinging: !!detail.swinging,
        direction: detail.direction || 0,
        loft: detail.loft || 0,
        power: detail.power || 1,
      };
      if (detail.durationMs) window.setTimeout(reset, detail.durationMs);
    };

    window.addEventListener("crease-desktop-control", handleControl);
    return () =>
      window.removeEventListener("crease-desktop-control", handleControl);
  }, []);

  const latestMetrics = useRef(null);

  useImperativeHandle(ref, () => ({
    getSwingMetrics: () => latestMetrics.current,
    getPeakProfile: () => trackerRef.current?.getPeakProfile(),
    getBatWorldPosition: () =>
      groupRef.current?.getWorldPosition(new THREE.Vector3()),
    resetTracker: () => trackerRef.current?.reset(),
  }));

  useFrame(() => {
    if (!trackerRef.current || !groupRef.current) return;

    let sample;
    if (controlMode === "mouse") {
      sample = {
        rotationRateGamma: mouseSwingRef.current.x * 220,
        rotationRateBeta: -mouseSwingRef.current.y * 160,
        accelX: 0,
        accelY: 0,
        accelZ: mouseSwingRef.current.active ? -8 : 0,
      };
    } else if (controlMode === "desktop") {
      const keys = keyboardRef.current;
      const swingPower = keys.swinging ? 220 * keys.power : 35;
      sample = {
        rotationRateGamma: (keys.direction || 0.12) * swingPower,
        rotationRateBeta: keys.loft * (keys.swinging ? 155 : 35),
        accelX: 0,
        accelY: 0,
        accelZ: keys.swinging ? -10 * keys.power : 0,
      };
    } else {
      const live = getLive();
      sample = {
        rotationRateGamma: live.rotationRateGamma,
        rotationRateBeta: live.rotationRateBeta,
        accelX: live.accelX,
        accelY: live.accelY,
        accelZ: live.accelZ,
      };
    }

    const metrics = trackerRef.current.ingest(sample);
    latestMetrics.current = metrics;

    // Map swing angle/direction to bat rotation for visual feedback.
    const targetRotZ = THREE.MathUtils.clamp(
      (metrics.rotationRate / 300) *
        (metrics.swingDirection === "off-side" ? 1 : -1),
      -1.4,
      1.4,
    );
    const targetRotX = THREE.MathUtils.clamp(
      metrics.swingAngle / 90,
      -0.8,
      0.8,
    );

    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      targetRotZ,
      0.35,
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetRotX,
      0.35,
    );
  });

  return (
    <group ref={groupRef} position={[0.22, 0.78, 0.08]}>
      <RigidBody ref={rigidRef} type="kinematicPosition" colliders="hull">
        {/* Handle */}
        <mesh position={[0, 0.44, 0]} castShadow>
          <cylinderGeometry args={[0.026, 0.032, 0.34, 12]} />
          <meshStandardMaterial color="#3a2416" roughness={0.6} />
        </mesh>
        {/* Blade */}
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[0.17, 0.72, 0.055]} />
          <meshStandardMaterial
            color="#e6bd78"
            emissive="#4a2f12"
            emissiveIntensity={0.12}
            roughness={0.42}
          />
        </mesh>
        <mesh position={[0, -0.22, 0.03]} castShadow>
          <boxGeometry args={[0.18, 0.035, 0.012]} />
          <meshStandardMaterial color="#f8ead1" roughness={0.35} />
        </mesh>
      </RigidBody>
    </group>
  );
});

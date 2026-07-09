"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * useDeviceMotion
 * Subscribes to DeviceOrientationEvent + DeviceMotionEvent and exposes
 * a ref-based live reading (for per-frame game loop reads, avoiding
 * React re-renders on every sensor tick) plus a low-frequency state
 * snapshot for UI display/debugging.
 */
export function useDeviceMotion({ enabled = true } = {}) {
  const liveRef = useRef({
    alpha: 0,
    beta: 0,
    gamma: 0,
    accelX: 0,
    accelY: 0,
    accelZ: 0,
    rotationRateAlpha: 0,
    rotationRateBeta: 0,
    rotationRateGamma: 0,
    timestamp: 0,
  });

  const [supported, setSupported] = useState(true);
  const [debugSnapshot, setDebugSnapshot] = useState(liveRef.current);

  useEffect(() => {
    if (!enabled) return;
    if (typeof window === "undefined") return;

    if (
      typeof window.DeviceOrientationEvent === "undefined" &&
      typeof window.DeviceMotionEvent === "undefined"
    ) {
      setSupported(false);
      return;
    }

    const handleOrientation = (event) => {
      liveRef.current.alpha = event.alpha ?? liveRef.current.alpha;
      liveRef.current.beta = event.beta ?? liveRef.current.beta;
      liveRef.current.gamma = event.gamma ?? liveRef.current.gamma;
      liveRef.current.timestamp = performance.now();
    };

    const handleMotion = (event) => {
      const accel = event.accelerationIncludingGravity || event.acceleration;
      if (accel) {
        liveRef.current.accelX = accel.x ?? 0;
        liveRef.current.accelY = accel.y ?? 0;
        liveRef.current.accelZ = accel.z ?? 0;
      }
      const rr = event.rotationRate;
      if (rr) {
        liveRef.current.rotationRateAlpha = rr.alpha ?? 0;
        liveRef.current.rotationRateBeta = rr.beta ?? 0;
        liveRef.current.rotationRateGamma = rr.gamma ?? 0;
      }
      liveRef.current.timestamp = performance.now();
    };

    window.addEventListener("deviceorientation", handleOrientation, true);
    window.addEventListener("devicemotion", handleMotion, true);

    const debugInterval = setInterval(() => {
      setDebugSnapshot({ ...liveRef.current });
    }, 200);

    return () => {
      window.removeEventListener("deviceorientation", handleOrientation, true);
      window.removeEventListener("devicemotion", handleMotion, true);
      clearInterval(debugInterval);
    };
  }, [enabled]);

  const getLive = useCallback(() => liveRef.current, []);

  return { getLive, supported, debugSnapshot };
}

/**
 * Requests iOS 13+ permission for motion sensors. Must be called from
 * within a user gesture (button tap).
 */
export async function requestMotionPermission() {
  const results = { orientation: "granted", motion: "granted" };

  try {
    if (
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function"
    ) {
      results.orientation = await DeviceOrientationEvent.requestPermission();
    }
    if (
      typeof DeviceMotionEvent !== "undefined" &&
      typeof DeviceMotionEvent.requestPermission === "function"
    ) {
      results.motion = await DeviceMotionEvent.requestPermission();
    }
  } catch (err) {
    return { orientation: "denied", motion: "denied", error: err };
  }

  return results;
}

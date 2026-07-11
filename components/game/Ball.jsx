"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Ball
 * Animates along a pre-computed release -> bounce -> arrival path
 * driven by an external progress value (0-1) supplied via the
 * `progressRef` from GameLoop, keeping ball motion perfectly in sync
 * with the flight-duration timer used for timing calculations.
 */
export const Ball = forwardRef(function Ball({ path, visible }, ref) {
  const meshRef = useRef();
  const trailRef = useRef([]);

  useImperativeHandle(ref, () => ({
    setProgress: (t) => {
      if (!meshRef.current || !path) return;
      const pos = samplePath(path, t);
      meshRef.current.position.set(pos.x, pos.y, pos.z);
      return pos;
    },
    getPosition: () => meshRef.current?.position.clone(),
  }));

  if (!path) return null;

  return (
    <mesh
      ref={meshRef}
      visible={visible}
      castShadow
      position={[path.release.x, path.release.y, path.release.z]}
    >
      <sphereGeometry args={[0.065, 20, 20]} />
      <meshStandardMaterial
        color="#e43f3f"
        emissive="#7a1111"
        emissiveIntensity={0.45}
        roughness={0.28}
      />
      <pointLight intensity={0.45} distance={2.2} color="#ff6262" />
    </mesh>
  );
});

/**
 * Samples a quadratic path through release -> bounce -> arrival.
 * t in [0, 1]. Uses two connected quadratic Beziers so the bounce
 * point is hit exactly at t = bounceT.
 */
export function samplePath(path, t, bounceT = 0.55) {
  const { release, bounce, arrival } = path;
  if (t <= bounceT) {
    const localT = t / bounceT;
    return quadBezier(
      release,
      midpoint(release, bounce, 0.5, true),
      bounce,
      localT,
    );
  }
  const localT = (t - bounceT) / (1 - bounceT);
  return quadBezier(
    bounce,
    midpoint(bounce, arrival, 0.5, false),
    arrival,
    localT,
  );
}

function midpoint(a, b, bulge, isFirstHalf) {
  return {
    x: (a.x + b.x) / 2,
    y: Math.max(a.y, b.y) + (isFirstHalf ? 0.3 : 0.15),
    z: (a.z + b.z) / 2,
  };
}

function quadBezier(p0, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    z: mt * mt * p0.z + 2 * mt * t * p1.z + t * t * p2.z,
  };
}

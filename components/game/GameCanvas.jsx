"use client";

import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Suspense } from "react";
import { Stadium } from "./Stadium";
import { GameLoop } from "./GameLoop";
import { CameraRig } from "./CameraRig";

export function GameCanvas() {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 55, near: 0.1, far: 200, position: [0, 1.6, 3] }}
    >
      <Suspense fallback={null}>
        <Physics gravity={[0, -9.81, 0]} timeStep="vary">
          <Stadium />
          <GameLoop />
        </Physics>
        <CameraRig />
      </Suspense>
    </Canvas>
  );
}

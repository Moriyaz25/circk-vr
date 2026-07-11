"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "@/store/gameStore";

const CAMERA_PRESETS = {
  broadcast: { position: [0, 3.2, 5.6], lookAt: [0, 0.9, -7] },
  bat: { position: [0.38, 1.25, 2.05], lookAt: [0, 0.78, -7.5] },
  helmet: { position: [0, 1.55, 1.05], lookAt: [0, 1.05, -10] },
  follow: { position: [0, 2.1, 3.4], lookAt: [0, 0.85, -5] },
};

export function CameraRig() {
  const { camera } = useThree();
  const cameraMode = useGameStore((s) => s.cameraMode);
  const phase = useGameStore((s) => s.phase);
  const targetPos = useRef(new THREE.Vector3());
  const targetLookAt = useRef(new THREE.Vector3());

  useFrame(() => {
    const preset = CAMERA_PRESETS[cameraMode] || CAMERA_PRESETS.broadcast;
    targetPos.current.set(...preset.position);
    targetLookAt.current.set(...preset.lookAt);

    // Slight dynamic push-in during the swing window for drama
    const swingBoost = phase === "swing-window" ? 0.85 : 1;
    camera.position.lerp(
      targetPos.current
        .clone()
        .multiplyScalar(1)
        .setZ(targetPos.current.z * swingBoost),
      0.06,
    );
    camera.lookAt(targetLookAt.current);
  });

  return null;
}

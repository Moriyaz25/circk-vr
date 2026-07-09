"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "@/store/gameStore";

const CAMERA_PRESETS = {
  broadcast: { position: [0, 4.2, 8], lookAt: [0, 1, -6] },
  bat: { position: [0.5, 1.5, 1.2], lookAt: [0, 1, -10] },
  helmet: { position: [0, 1.7, 0.8], lookAt: [0, 1.2, -12] },
  follow: { position: [0, 2.5, 4], lookAt: [0, 0.8, -4] },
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
      targetPos.current.clone().multiplyScalar(1).setZ(targetPos.current.z * swingBoost),
      0.06
    );
    camera.lookAt(targetLookAt.current);
  });

  return null;
}

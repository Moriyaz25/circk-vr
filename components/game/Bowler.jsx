"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BOWLER_Z } from "@/game/physics/ballTrajectory";

export function Bowler({ running }) {
  const groupRef = useRef();
  const legL = useRef();
  const legR = useRef();
  const startZ = BOWLER_Z - 6;

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (running) {
      groupRef.current.position.z = Math.min(
        groupRef.current.position.z + delta * 4.2,
        BOWLER_Z
      );
      const t = performance.now() / 120;
      if (legL.current) legL.current.rotation.x = Math.sin(t) * 0.6;
      if (legR.current) legR.current.rotation.x = -Math.sin(t) * 0.6;
    } else {
      groupRef.current.position.z = startZ;
      if (legL.current) legL.current.rotation.x = 0;
      if (legR.current) legR.current.rotation.x = 0;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, startZ]}>
      <mesh position={[0, 1.5, 0]} castShadow>
        <capsuleGeometry args={[0.22, 0.7, 6, 12]} />
        <meshStandardMaterial color="#e8e4d8" />
      </mesh>
      <mesh position={[0, 1.95, 0]} castShadow>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color="#c99a6c" />
      </mesh>
      <mesh ref={legL} position={[-0.1, 0.75, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.7, 4, 8]} />
        <meshStandardMaterial color="#1c1c1c" />
      </mesh>
      <mesh ref={legR} position={[0.1, 0.75, 0]} castShadow>
        <capsuleGeometry args={[0.09, 0.7, 4, 8]} />
        <meshStandardMaterial color="#1c1c1c" />
      </mesh>
    </group>
  );
}

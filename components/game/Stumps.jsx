"use client";

import { RigidBody } from "@react-three/rapier";

export function Stumps({ position = [0, 0, 0.3], onHit }) {
  return (
    <group position={position}>
      <RigidBody
        type="fixed"
        colliders="cuboid"
        onCollisionEnter={() => onHit?.()}
      >
        {[-0.09, 0, 0.09].map((x) => (
          <mesh key={x} position={[x, 0.35, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.71, 8]} />
            <meshStandardMaterial color="#e8d9b5" />
          </mesh>
        ))}
        <mesh position={[-0.045, 0.72, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.12, 6]} />
          <meshStandardMaterial color="#e8d9b5" />
        </mesh>
        <mesh position={[0.045, 0.72, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.12, 6]} />
          <meshStandardMaterial color="#e8d9b5" />
        </mesh>
      </RigidBody>
    </group>
  );
}

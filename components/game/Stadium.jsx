"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody } from "@react-three/rapier";
import * as THREE from "three";

function FloodLight({ position }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.05, 0.08, 9, 8]} />
        <meshStandardMaterial color="#2a2a2a" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.6, 0]}>
        <boxGeometry args={[1.6, 1, 0.3]} />
        <meshStandardMaterial
          color="#fff6d9"
          emissive="#ffd873"
          emissiveIntensity={2.2}
        />
      </mesh>
      <spotLight
        position={[0, 4.6, 0]}
        target-position={[0, 0, 0]}
        angle={0.5}
        penumbra={0.6}
        intensity={40}
        castShadow
        color="#ffe9a8"
      />
    </group>
  );
}

function CrowdStand({ rotationY, radius }) {
  const dots = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 60; i++) {
      arr.push({
        x: (Math.random() - 0.5) * 14,
        y: Math.random() * 2.4,
        hue: Math.random(),
      });
    }
    return arr;
  }, []);

  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((child, i) => {
      child.position.y = dots[i].y + Math.sin(t * 2 + i) * 0.05;
    });
  });

  return (
    <group rotation={[0, rotationY, 0]} position={[0, 1.2, -radius]}>
      <mesh receiveShadow>
        <boxGeometry args={[16, 3, 1]} />
        <meshStandardMaterial color="#1a1410" />
      </mesh>
      <group ref={groupRef} position={[0, 0, 0.6]}>
        {dots.map((d, i) => (
          <mesh key={i} position={[d.x, d.y, 0]}>
            <sphereGeometry args={[0.12, 6, 6]} />
            <meshStandardMaterial
              color={new THREE.Color().setHSL(d.hue, 0.6, 0.55)}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function Stadium() {
  return (
    <>
      <ambientLight intensity={0.35} color="#8fb0a0" />
      <hemisphereLight args={["#274a34", "#07130b", 0.4]} />

      {/* Outfield */}
      <RigidBody type="fixed" colliders="cuboid" friction={0.9}>
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[30, 48]} />
          <meshStandardMaterial color="#123a1e" roughness={0.95} />
        </mesh>
      </RigidBody>

      {/* Pitch strip */}
      <mesh
        receiveShadow
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, -9]}
      >
        <planeGeometry args={[3, 22]} />
        <meshStandardMaterial color="#d4c48a" roughness={0.85} />
      </mesh>

      {/* Crease lines */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[2.6, 0.05]} />
        <meshStandardMaterial color="#f4f1ea" />
      </mesh>

      {/* Floodlights, four towers */}
      <FloodLight position={[26, 0, 26]} />
      <FloodLight position={[-26, 0, 26]} />
      <FloodLight position={[26, 0, -26]} />
      <FloodLight position={[-26, 0, -26]} />

      {/* Crowd ring */}
      <CrowdStand rotationY={0} radius={29} />
      <CrowdStand rotationY={Math.PI} radius={29} />
      <CrowdStand rotationY={Math.PI / 2} radius={29} />
      <CrowdStand rotationY={-Math.PI / 2} radius={29} />

      <fog attach="fog" args={["#07130b", 20, 55]} />
    </>
  );
}

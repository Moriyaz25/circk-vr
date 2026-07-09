"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function Particles() {
  const ref = useRef();
  const count = 120;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14;
      arr[i * 3 + 1] = Math.random() * 6;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 10 - 4;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const posAttr = ref.current.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      const y = posAttr.getY(i) + delta * 0.15;
      posAttr.setY(i, y > 6 ? 0 : y);
    }
    posAttr.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial color="#ffd873" size={0.035} transparent opacity={0.5} />
    </points>
  );
}

function RotatingBat() {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.6) * 0.5;
    ref.current.rotation.y = clock.getElapsedTime() * 0.25;
  });
  return (
    <group ref={ref} position={[0, 0.2, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.35, 1.6, 0.12]} />
        <meshStandardMaterial
          color="#d4a86a"
          roughness={0.4}
          emissive="#ffd873"
          emissiveIntensity={0.08}
        />
      </mesh>
      <mesh position={[0, 1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 0.9, 12]} />
        <meshStandardMaterial color="#2c1a10" roughness={0.6} />
      </mesh>
    </group>
  );
}

export function HeroScene() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 50, position: [0, 0.5, 4.2] }}
      gl={{ antialias: true }}
    >
      <Suspense fallback={null}>
        <ambientLight intensity={0.4} color="#8fb0a0" />
        <spotLight
          position={[3, 5, 3]}
          angle={0.4}
          intensity={30}
          color="#ffe9a8"
          castShadow
        />
        <spotLight position={[-3, 3, -2]} angle={0.5} intensity={10} color="#2a7a3c" />
        <RotatingBat />
        <Particles />
        <fog attach="fog" args={["#07130b", 4, 11]} />
      </Suspense>
    </Canvas>
  );
}

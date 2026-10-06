"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";

// Three.js / WebGL hero visual - tea leaves drifting through the air in the logo colours.
// Later this can become a 3D villa model, a 360° view, or an interactive landscape.

const leafShape = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, -1);
  shape.quadraticCurveTo(0.75, -0.2, 0, 1);
  shape.quadraticCurveTo(-0.75, -0.2, 0, -1);
  return shape;
})();

const colors = ["#b5d343", "#8fb339", "#5f7d14", "#b5d343", "#ffa91a"];

function Leaf({ seed }: { seed: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const r = (n: number) => {
    const x = Math.sin(seed * 9301 + n * 49297) * 233280;
    return x - Math.floor(x);
  };
  const params = useMemo(
    () => ({
      x: (r(1) - 0.5) * 14,
      y: (r(2) - 0.5) * 10,
      z: (r(3) - 0.5) * 6 - 1,
      scale: 0.15 + r(4) * 0.3,
      fall: 0.2 + r(5) * 0.4,
      sway: r(6) * Math.PI * 2,
      spin: 0.3 + r(7) * 0.8,
      color: colors[Math.floor(r(8) * colors.length)],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed],
  );

  useFrame(({ clock }, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    mesh.position.y -= params.fall * delta;
    mesh.position.x = params.x + Math.sin(t * 0.6 + params.sway) * 0.6;
    mesh.rotation.x += params.spin * delta;
    mesh.rotation.z = Math.sin(t * 0.8 + params.sway) * 0.8;
    if (mesh.position.y < -6) mesh.position.y = 6;
  });

  return (
    <mesh ref={ref} position={[params.x, params.y, params.z]} scale={params.scale}>
      <shapeGeometry args={[leafShape]} />
      <meshStandardMaterial color={params.color} side={THREE.DoubleSide} roughness={0.5} />
    </mesh>
  );
}

export default function HeroScene() {
  return (
    <Canvas camera={{ position: [0, 0, 7], fov: 50 }} dpr={[1, 2]}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 5, 5]} intensity={1.4} color="#fff4d6" />
      {Array.from({ length: 45 }).map((_, i) => (
        <Leaf key={i} seed={i + 1} />
      ))}
      <Sparkles count={60} scale={12} size={2.5} speed={0.25} color="#ffa91a" />
    </Canvas>
  );
}

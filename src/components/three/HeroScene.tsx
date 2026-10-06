"use client";

import { Canvas } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";

// Three.js / WebGL hero visual - placeholder floating form + light particles.
// Later this can become a 3D villa model, a 360° view, or an interactive landscape.
export default function HeroScene() {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 2]}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 4, 5]} intensity={1.2} />
      <Float speed={1.5} rotationIntensity={0.6} floatIntensity={1.2}>
        <mesh>
          <torusKnotGeometry args={[1.1, 0.32, 200, 32]} />
          <meshStandardMaterial color="#c8a96a" metalness={0.7} roughness={0.25} />
        </mesh>
      </Float>
      <Sparkles count={80} scale={8} size={2} speed={0.3} color="#e9dcc0" />
    </Canvas>
  );
}

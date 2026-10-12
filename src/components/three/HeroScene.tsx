"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";

// Three.js / WebGL hero visual - realistic 3D Ceylon tea leaves (Camellia sinensis)
// tumbling through the air, plus a few "two leaves and a bud" sprigs.
// Leaves are procedural: serrated elliptic outline, folded along the midrib,
// curled towards the tip, with painted veins and a waxy clearcoat.

// ---------- deterministic randomness ----------

const rand = (seed: number, n: number) => {
  const x = Math.sin(seed * 9301 + n * 49297) * 233280;
  return x - Math.floor(x);
};

// ---------- leaf geometry ----------

type LeafShape = { length: number; width: number; serrations: number; fold: number; curl: number; twist: number };

function makeLeafGeometry({ length, width, serrations, fold, curl, twist }: LeafShape) {
  const rows = 32;
  const cols = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rows; i++) {
    const t = i / rows; // 0 = base, 1 = tip
    // Tea leaf outline: narrow wedge base, widest just below the middle, acute tip
    const hw = (width / 2) * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.8);
    const tooth = 1 - 0.07 * (t * serrations - Math.floor(t * serrations)); // saw-toothed margin
    const y = (t - 0.5) * length;
    const angle = twist * (t - 0.5);

    for (let j = 0; j <= cols; j++) {
      const v = (j / cols) * 2 - 1; // -1 edge, 0 midrib, 1 edge
      const edge = Math.pow(Math.abs(v), 3);
      let x = v * hw * (1 - (1 - tooth) * edge * (t > 0.08 && t < 0.95 ? 1 : 0));
      let z = fold * hw * v * v - curl * t * t * length * 0.35; // V-fold along midrib + tip curl
      // slight twist along the length
      const xt = x * Math.cos(angle) - z * Math.sin(angle);
      z = x * Math.sin(angle) + z * Math.cos(angle);
      x = xt;

      positions.push(x, y, z);
      uvs.push((v + 1) / 2, t);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + cols + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// ---------- leaf textures (colour + vein bump) ----------

type Palette = { base: string; tip: string; vein: string; edge: string };

const palettes: Record<string, Palette> = {
  young: { base: "#d3e27a", tip: "#9cc03f", vein: "#eef5c2", edge: "#86a832" },
  mature: { base: "#6e9a32", tip: "#355f1c", vein: "#a9cc72", edge: "#2c5017" },
  deep: { base: "#4a7a2a", tip: "#1f4416", vein: "#86ad58", edge: "#173512" },
  withered: { base: "#e0a238", tip: "#a5611b", vein: "#f4cf86", edge: "#8a4d14" },
  bud: { base: "#e2ecb0", tip: "#bcd46a", vein: "#f6faea", edge: "#a7c056" },
};

const W = 256;
const H = 512;

// Draws midrib + alternating lateral veins that curve towards the tip.
function drawVeins(ctx: CanvasRenderingContext2D, color: string, alpha: number, midWidth: number) {
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.globalAlpha = alpha;
  ctx.lineWidth = midWidth;
  ctx.beginPath();
  ctx.moveTo(W / 2, H);
  ctx.lineTo(W / 2, 6);
  ctx.stroke();

  ctx.lineWidth = midWidth * 0.35;
  for (let k = 0; k < 10; k++) {
    const y = H * (0.9 - k * 0.085);
    for (const side of [-1, 1]) {
      const start = y + (side === 1 ? 12 : 0); // alternate veins
      ctx.beginPath();
      ctx.moveTo(W / 2, start);
      ctx.quadraticCurveTo(W / 2 + side * W * 0.25, start - 20, W / 2 + side * W * 0.46, start - 70);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function makeLeafTextures(p: Palette) {
  const color = document.createElement("canvas");
  color.width = W;
  color.height = H;
  const c = color.getContext("2d")!;

  // Lengthwise colour: lighter at the base, deeper at the tip (canvas top = leaf tip)
  const length = c.createLinearGradient(0, H, 0, 0);
  length.addColorStop(0, p.base);
  length.addColorStop(1, p.tip);
  c.fillStyle = length;
  c.fillRect(0, 0, W, H);

  // Darker margins
  const across = c.createLinearGradient(0, 0, W, 0);
  across.addColorStop(0, p.edge);
  across.addColorStop(0.2, "rgba(0,0,0,0)");
  across.addColorStop(0.8, "rgba(0,0,0,0)");
  across.addColorStop(1, p.edge);
  c.fillStyle = across;
  c.globalAlpha = 0.55;
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;

  // Fine mottling so leaves don't look flat
  for (let i = 0; i < 900; i++) {
    c.fillStyle = Math.random() > 0.5 ? "rgba(255,255,230,0.05)" : "rgba(0,30,0,0.06)";
    c.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  drawVeins(c, p.vein, 0.55, 6);

  // Bump map: veins slightly sunken into the leaf surface
  const bump = document.createElement("canvas");
  bump.width = W;
  bump.height = H;
  const b = bump.getContext("2d")!;
  b.fillStyle = "#808080";
  b.fillRect(0, 0, W, H);
  drawVeins(b, "#303030", 1, 7);

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bump);
  return { map, bumpMap };
}

function makeLeafMaterial(p: Palette, sheen = 0) {
  const { map, bumpMap } = makeLeafTextures(p);
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap,
    bumpScale: 2,
    roughness: 0.42,
    clearcoat: 0.6, // waxy tea-leaf cuticle
    clearcoatRoughness: 0.35,
    sheen, // silvery down on young buds
    sheenColor: new THREE.Color("#f4f8e8"),
    side: THREE.DoubleSide,
  });
}

// ---------- falling motion ----------

function Falling({ seed, scale, children }: { seed: number; scale: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const p = useMemo(
    () => ({
      x: (rand(seed, 1) - 0.5) * 15,
      y: (rand(seed, 2) - 0.5) * 11,
      z: (rand(seed, 3) - 0.5) * 6 - 1,
      fall: 0.25 + rand(seed, 4) * 0.35,
      sway: rand(seed, 5) * Math.PI * 2,
      swayAmp: 0.4 + rand(seed, 6) * 0.6,
      spinX: (rand(seed, 7) - 0.5) * 1.6,
      spinY: (rand(seed, 8) - 0.5) * 1.2,
      flutter: 1.2 + rand(seed, 9) * 1.6,
    }),
    [seed],
  );

  useFrame(({ clock }, delta) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    // fall a little faster when edge-on, slower when flat - like a real leaf
    const flat = Math.abs(Math.cos(g.rotation.x));
    g.position.y -= p.fall * (0.6 + 0.6 * (1 - flat)) * delta;
    g.position.x = p.x + Math.sin(t * 0.5 + p.sway) * p.swayAmp;
    g.rotation.x += p.spinX * delta;
    g.rotation.y += p.spinY * delta;
    g.rotation.z = Math.sin(t * p.flutter + p.sway) * 0.6;
    if (g.position.y < -6.5) {
      g.position.y = 6.5;
    }
  });

  return (
    <group ref={ref} position={[p.x, p.y, p.z]} rotation={[rand(seed, 10) * 6, rand(seed, 11) * 6, 0]} scale={scale}>
      {children}
    </group>
  );
}

// ---------- scene ----------

function TeaLeaves() {
  const assets = useMemo(() => {
    const geometries = [
      makeLeafGeometry({ length: 2, width: 0.85, serrations: 16, fold: 0.35, curl: 0.25, twist: 0.25 }),
      makeLeafGeometry({ length: 2, width: 0.75, serrations: 14, fold: 0.5, curl: 0.45, twist: -0.4 }),
      makeLeafGeometry({ length: 2, width: 0.9, serrations: 18, fold: 0.2, curl: 0.15, twist: 0.6 }),
    ];
    const bud = makeLeafGeometry({ length: 1.1, width: 0.32, serrations: 10, fold: 1.6, curl: 0.2, twist: 0.3 });
    const stem = new THREE.CylinderGeometry(0.025, 0.035, 1.3, 6);
    const materials = {
      young: makeLeafMaterial(palettes.young),
      mature: makeLeafMaterial(palettes.mature),
      deep: makeLeafMaterial(palettes.deep),
      withered: makeLeafMaterial(palettes.withered),
      bud: makeLeafMaterial(palettes.bud, 0.8),
      stem: new THREE.MeshStandardMaterial({ color: "#7d8f34", roughness: 0.6 }),
    };
    return { geometries, bud, stem, materials };
  }, []);

  // Free GPU memory when the hero unmounts
  useEffect(
    () => () => {
      [...assets.geometries, assets.bud, assets.stem].forEach((g) => g.dispose());
      Object.values(assets.materials).forEach((m) => {
        const pm = m as THREE.MeshPhysicalMaterial;
        pm.map?.dispose();
        pm.bumpMap?.dispose();
        m.dispose();
      });
    },
    [assets],
  );

  const { geometries, bud, stem, materials } = assets;

  const pickMaterial = (seed: number) => {
    const r = rand(seed, 20);
    if (r < 0.3) return materials.young;
    if (r < 0.65) return materials.mature;
    if (r < 0.85) return materials.deep;
    return materials.withered;
  };

  return (
    <>
      {Array.from({ length: 36 }).map((_, i) => {
        const seed = i + 1;
        return (
          <Falling key={`leaf-${seed}`} seed={seed} scale={0.22 + rand(seed, 12) * 0.32}>
            <mesh geometry={geometries[i % geometries.length]} material={pickMaterial(seed)} />
          </Falling>
        );
      })}

      {/* "Two leaves and a bud" - the sprig tea pluckers pick */}
      {Array.from({ length: 5 }).map((_, i) => {
        const seed = 100 + i;
        return (
          <Falling key={`sprig-${seed}`} seed={seed} scale={0.32 + rand(seed, 12) * 0.18}>
            <mesh geometry={stem} material={materials.stem} position={[0, -0.2, 0]} />
            <mesh geometry={bud} material={materials.bud} position={[0, 0.85, 0.02]} />
            <mesh geometry={geometries[0]} material={materials.young} position={[0.45, 0.45, 0]} rotation={[0.3, 0.2, -0.75]} scale={0.7} />
            <mesh geometry={geometries[1]} material={materials.mature} position={[-0.5, 0.05, 0]} rotation={[-0.3, -0.2, 0.85]} scale={0.8} />
          </Falling>
        );
      })}
    </>
  );
}

export default function HeroScene() {
  return (
    <Canvas camera={{ position: [0, 0, 7], fov: 50 }} dpr={[1, 2]} gl={{ antialias: true }}>
      <hemisphereLight args={["#f3f7e0", "#1c3a20", 0.9]} />
      <directionalLight position={[4, 6, 5]} intensity={2} color="#fff1d0" />
      <directionalLight position={[-5, -2, 3]} intensity={0.5} color="#b5d343" />
      <TeaLeaves />
      <Sparkles count={60} scale={12} size={2.5} speed={0.25} color="#ffa91a" />
    </Canvas>
  );
}

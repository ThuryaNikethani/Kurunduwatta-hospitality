"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";

// Three.js / WebGL hero visual - realistic 3D Ceylon tea leaves (Camellia sinensis)
// tumbling through the air, plus a few "two leaves and a bud" sprigs.
//
// What makes it read as a tea leaf:
// - broad elliptic blade (~2.5x longer than wide), short blunt-pointed tip, short petiole
// - regular forward-pointing serrations along the margin
// - 8 pairs of lateral veins curving forward and looping before the edge
// - "quilted" (bullate) surface: puckered between sunken veins
// - slightly domed blade with edges curling down, gently wavy margin
// - glossy dark green on top, paler matte green underneath

// ---------- deterministic randomness ----------

const rand = (seed: number, n: number) => {
  const x = Math.sin(seed * 9301 + n * 49297) * 233280;
  return x - Math.floor(x);
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Lateral veins: where vein k sits along the leaf (t) at distance a (0 midrib .. 1 edge).
// Shared by the geometry (sunken veins) and the texture (painted veins) so they line up.
const PAIRS = 8;
const veinT = (k: number, a: number) => (k + 0.6) / (PAIRS + 1.2) + 0.15 * a + 0.07 * a * a;

// ---------- leaf geometry ----------

type LeafShape = {
  length: number;
  width: number;
  teeth: number;
  dome: number;
  quilt: number;
  wave: number;
  arch: number;
  twist: number;
};

function makeLeafGeometry({ length, width, teeth, dome, quilt, wave, arch, twist }: LeafShape) {
  const rows = 96;
  const cols = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rows; i++) {
    const t = i / rows; // 0 = base (petiole), 1 = tip
    // Broad elliptic outline with a short acuminate (blunt-pointed) tip
    let profile = Math.pow(Math.sin(Math.PI * t), 0.6);
    profile *= 1 - 0.28 * smooth(0.74, 1, t);
    const hw = (width / 2) * profile;

    // Forward-pointing teeth: slow rise, sharp drop (tooth points to the tip)
    const phase = t * teeth - Math.floor(t * teeth);
    const toothed = t > 0.1 && t < 0.96 ? 1 : 0;
    const margin = 1 - 0.055 * (1 - phase) * toothed;

    const y = (t - 0.5) * length;
    const angle = twist * (t - 0.5);

    for (let j = 0; j <= cols; j++) {
      const v = (j / cols) * 2 - 1; // -1 edge, 0 midrib, 1 edge
      const a = Math.abs(v);
      let x = v * hw * (1 - (1 - margin) * Math.pow(a, 4));

      // Domed blade: edges curl down; whole leaf arches along its length
      let z = -dome * hw * v * v - arch * length * (t - 0.5) * (t - 0.5);
      // Sunken midrib groove
      z -= 0.01 * length * Math.exp(-(v * v) / 0.003) * profile;
      // Quilted surface: raised between the lateral veins, sunken on them
      const vp = ((t - 0.15 * a - 0.07 * a * a) * (PAIRS + 1.2)) - 0.6;
      const between = Math.sin(Math.PI * (vp - Math.floor(vp)));
      z += quilt * length * between * Math.sin(Math.PI * Math.min(a / 0.92, 1)) * smooth(0.04, 0.12, t) * (1 - smooth(0.9, 0.98, t));
      // Gently wavy margin
      z += wave * length * Math.sin(t * Math.PI * 7) * a * a * a;

      // Slight twist along the length
      const xt = x * Math.cos(angle) - z * Math.sin(angle);
      z = x * Math.sin(angle) + z * Math.cos(angle);
      x = xt;

      positions.push(x, y, z);
      uvs.push((v + 1) / 2, t);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const p = i * (cols + 1) + j;
      const q = p + cols + 1;
      indices.push(p, q, p + 1, q, q + 1, p + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// The bud: an immature leaf rolled up lengthwise into a slim spindle.
// The blade is wrapped ~1.2 turns around its own axis (spiralling slightly inward),
// so the overlapping leaf edge winds around the bud and it ends in a sharp tip.
function makeBudGeometry({ length, width, turns, bend }: { length: number; width: number; turns: number; bend: number }) {
  const rows = 64;
  const cols = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const sweep = turns * Math.PI * 2;

  for (let i = 0; i <= rows; i++) {
    const t = i / rows; // 0 = base, 1 = tip
    // Unrolled blade half-width: joins the stem at the base, fullest low down, long sharp tip
    const hw =
      (width / 2) *
      (0.5 * (1 - t) + Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.65) * (1 - 0.45 * smooth(0.55, 1, t)));
    const r0 = (2 * hw) / (sweep * 0.875); // radius so the blade's width wraps `turns` times
    const y = (t - 0.5) * length;
    const lean = bend * t * t; // bud curves gently to one side

    for (let j = 0; j <= cols; j++) {
      const s = j / cols; // across the blade: outer edge -> inner edge
      const theta = s * sweep + t * 1.6; // the rolled edge spirals up the bud
      // inner layers sit inside the outer ones; the free outer edge lifts slightly so the roll is visible
      const r = r0 * (1 - 0.3 * s) * (1 + 0.2 * Math.exp(-s / 0.035) * (1 - t));
      positions.push(r * Math.cos(theta) + lean, y, r * Math.sin(theta));
      uvs.push(s, t);
    }
  }

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const p = i * (cols + 1) + j;
      const q = p + cols + 1;
      indices.push(p, q, p + 1, q, q + 1, p + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Bud surface: fresh pale lime, a darker overlapping edge, and fine silvery down (no veins yet)
function makeBudMaterials(p: Palette) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 512;
  const c = canvas.getContext("2d")!;
  const along = c.createLinearGradient(0, 512, 0, 0);
  along.addColorStop(0, p.base);
  along.addColorStop(1, p.tip);
  c.fillStyle = along;
  c.fillRect(0, 0, 128, 512);
  // the outer edge of the rolled blade (u = 0) reads as a thin darker line winding around the bud
  const edge = c.createLinearGradient(0, 0, 26, 0);
  edge.addColorStop(0, "rgba(240,250,200,0.9)"); // thin pale rim of the leaf edge
  edge.addColorStop(0.15, p.edge);
  edge.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = edge;
  c.fillRect(0, 0, 26, 512);
  // fine downy hairs
  c.strokeStyle = "rgba(250,252,240,0.14)";
  c.lineWidth = 0.6;
  for (let i = 0; i < 500; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 512;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (Math.random() - 0.5) * 2, y - 3 - Math.random() * 4);
    c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;

  const shared = {
    sheen: 1, // silvery down
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color("#f4f8e6"),
    emissive: new THREE.Color("#4f8a00"),
  };
  const top = new THREE.MeshPhysicalMaterial({ ...shared, map, roughness: 0.55, emissiveIntensity: 0.28, side: THREE.FrontSide });
  const back = new THREE.MeshPhysicalMaterial({ ...shared, map: map.clone(), roughness: 0.6, emissiveIntensity: 0.2, side: THREE.BackSide });
  return { top, back };
}

// ---------- leaf textures ----------

type Palette = { base: string; tip: string; edge: string; midrib: string; vein: string };

// Top (glossy) and underside (paler, matte, veins more visible) colours
const palettes = {
  flush: {
    top: { base: "#b7d35a", tip: "#8fb43a", edge: "#7aa02c", midrib: "#dceba0", vein: "#cfe28c" },
    back: { base: "#cfe29a", tip: "#b9d27a", edge: "#a9c46a", midrib: "#eef6cf", vein: "#e3efb7" },
  },
  mature: {
    top: { base: "#3f7426", tip: "#2b5a1b", edge: "#204614", midrib: "#8db55a", vein: "#5f8f3a" },
    back: { base: "#87a95e", tip: "#77984f", edge: "#6a8a45", midrib: "#c4d99a", vein: "#a9c47f" },
  },
  deep: {
    top: { base: "#2c5a1c", tip: "#1d4213", edge: "#15330e", midrib: "#6f9a45", vein: "#46732b" },
    back: { base: "#76985a", tip: "#67884d", edge: "#5b7a43", midrib: "#b2cb8b", vein: "#97b673" },
  },
  // Young shoot ("two leaves and a bud"): bright lime / yellow-green
  shoot: {
    top: { base: "#9fd31f", tip: "#86c214", edge: "#73ad0e", midrib: "#c9ec6a", vein: "#aedc3a" },
    back: { base: "#b4de45", tip: "#a2d332", edge: "#93c628", midrib: "#d6f08a", vein: "#c0e45e" },
  },
  bud: {
    top: { base: "#a6d626", tip: "#90c818", edge: "#82bb14", midrib: "#c6ea66", vein: "#b0dc40" },
    back: { base: "#b9e04e", tip: "#a8d63a", edge: "#9acb30", midrib: "#d3ee84", vein: "#c2e45c" },
  },
} satisfies Record<string, { top: Palette; back: Palette }>;

const W = 256;
const H = 640;
const px = (v: number) => W / 2 + (v * W) / 2; // leaf coordinate v (-1..1) -> canvas x
const py = (t: number) => H * (1 - t); // leaf t (0 base .. 1 tip) -> canvas y (tip at top)

// Midrib plus looping (brochidodromous) lateral veins, matching the geometry.
function drawVeins(ctx: CanvasRenderingContext2D, midrib: string, vein: string, strength: number) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Midrib: thick at the base, tapering to the tip
  for (let s = 0; s < 40; s++) {
    const t0 = s / 40;
    const t1 = (s + 1) / 40;
    ctx.strokeStyle = midrib;
    ctx.globalAlpha = 0.9 * strength;
    ctx.lineWidth = 9 * (1 - t0) + 1.5;
    ctx.beginPath();
    ctx.moveTo(px(0), py(t0));
    ctx.lineTo(px(0), py(t1));
    ctx.stroke();
  }

  // Lateral veins curving forward, then looping up to join the next vein near the margin
  ctx.strokeStyle = vein;
  for (let k = 0; k < PAIRS; k++) {
    for (const side of [-1, 1]) {
      ctx.globalAlpha = 0.75 * strength;
      ctx.lineWidth = 3.2 - k * 0.15;
      ctx.beginPath();
      for (let s = 0; s <= 20; s++) {
        const a = (s / 20) * 0.84;
        const x = px(side * a);
        const y = py(veinT(k, a));
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      // loop towards the next vein along the margin
      const end = veinT(k, 0.84);
      const next = k + 1 < PAIRS ? veinT(k + 1, 0.84) : Math.min(0.98, end + 0.08);
      ctx.quadraticCurveTo(px(side * 0.93), py((end + next) / 2), px(side * 0.86), py(next));
      ctx.stroke();

      // faint tertiary veinlets between the laterals
      ctx.globalAlpha = 0.25 * strength;
      ctx.lineWidth = 1;
      for (let m = 0; m < 4; m++) {
        const a0 = 0.15 + m * 0.18;
        const tMid = (veinT(k, a0) + (k + 1 < PAIRS ? veinT(k + 1, a0) : veinT(k, a0) + 0.1)) / 2;
        ctx.beginPath();
        ctx.moveTo(px(side * a0), py(veinT(k, a0)));
        ctx.lineTo(px(side * (a0 + 0.06)), py(tMid));
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function paintLeaf(p: Palette, gloss: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;

  const along = c.createLinearGradient(0, H, 0, 0);
  along.addColorStop(0, p.base);
  along.addColorStop(1, p.tip);
  c.fillStyle = along;
  c.fillRect(0, 0, W, H);

  const across = c.createLinearGradient(0, 0, W, 0);
  across.addColorStop(0, p.edge);
  across.addColorStop(0.18, "rgba(0,0,0,0)");
  across.addColorStop(0.82, "rgba(0,0,0,0)");
  across.addColorStop(1, p.edge);
  c.globalAlpha = 0.6;
  c.fillStyle = across;
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;

  // Leathery mottling
  for (let i = 0; i < 1400; i++) {
    c.fillStyle = Math.random() > 0.5 ? "rgba(255,255,220,0.04)" : "rgba(0,25,0,0.05)";
    const s = 1 + Math.random() * 3;
    c.fillRect(Math.random() * W, Math.random() * H, s, s);
  }
  drawVeins(c, p.midrib, p.vein, gloss ? 0.7 : 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function paintBump() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#909090";
  c.fillRect(0, 0, W, H);
  drawVeins(c, "#202020", "#383838", 1);
  return new THREE.CanvasTexture(canvas);
}

function makeLeafMaterials(pal: { top: Palette; back: Palette }, bump: THREE.Texture, hairy = false) {
  const top = new THREE.MeshPhysicalMaterial({
    map: paintLeaf(pal.top, true),
    bumpMap: bump,
    bumpScale: 3,
    roughness: hairy ? 0.75 : 0.38,
    clearcoat: hairy ? 0 : 0.85, // waxy, glossy tea-leaf cuticle
    clearcoatRoughness: 0.28,
    sheen: hairy ? 1 : 0, // silvery down on the bud
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color("#f5f8ec"),
    side: THREE.FrontSide,
  });
  const back = new THREE.MeshStandardMaterial({
    map: paintLeaf(pal.back, false),
    bumpMap: bump,
    bumpScale: -3, // veins stand out on the underside
    roughness: 0.8,
    side: THREE.BackSide,
  });
  return { top, back };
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
      spinX: (rand(seed, 7) - 0.5) * 1.4,
      spinY: (rand(seed, 8) - 0.5) * 1.1,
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
    if (g.position.y < -6.5) g.position.y = 6.5;
  });

  return (
    <group ref={ref} position={[p.x, p.y, p.z]} rotation={[rand(seed, 10) * 6, rand(seed, 11) * 6, 0]} scale={scale}>
      {children}
    </group>
  );
}

// A single leaf: glossy top + matte underside + short petiole
function Leaf({
  geometry,
  materials,
  petiole,
  stalk,
}: {
  geometry: THREE.BufferGeometry;
  materials: { top: THREE.Material; back: THREE.Material };
  petiole: THREE.BufferGeometry;
  stalk: THREE.Material;
}) {
  return (
    <group>
      <mesh geometry={geometry} material={materials.top} />
      <mesh geometry={geometry} material={materials.back} />
      <mesh geometry={petiole} material={stalk} position={[0, -1.09, -0.03]} />
    </group>
  );
}

// ---------- scene ----------

function TeaLeaves() {
  const assets = useMemo(() => {
    const geometries = [
      makeLeafGeometry({ length: 2, width: 0.86, teeth: 26, dome: 0.22, quilt: 0.014, wave: 0.012, arch: 0.18, twist: 0.12 }),
      makeLeafGeometry({ length: 2, width: 0.8, teeth: 24, dome: 0.3, quilt: 0.018, wave: 0.016, arch: 0.28, twist: -0.25 }),
      makeLeafGeometry({ length: 2, width: 0.92, teeth: 28, dome: 0.16, quilt: 0.012, wave: 0.01, arch: 0.12, twist: 0.3 }),
    ];
    // Young shoot leaves: narrower, pointed, smooth (not quilted), folded up along the midrib
    const shootLeaf = makeLeafGeometry({ length: 2, width: 0.64, teeth: 30, dome: -0.4, quilt: 0, wave: 0.004, arch: 0.08, twist: 0.1 });
    // The bud: an immature leaf rolled into a slim, pointed spindle, standing upright
    const bud = makeBudGeometry({ length: 1.5, width: 0.46, turns: 1.2, bend: 0.06 });
    const petiole = new THREE.CylinderGeometry(0.018, 0.026, 0.2, 6);
    // Thin, gently curving shoot stem
    const stem = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.07, -2.1, 0),
        new THREE.Vector3(0.03, -1.0, 0),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.02, 0.85, 0),
        new THREE.Vector3(0, 1.25, 0),
      ]),
      32,
      0.03,
      6,
      false,
    );
    const bump = paintBump();
    const materials = {
      flush: makeLeafMaterials(palettes.flush, bump),
      mature: makeLeafMaterials(palettes.mature, bump),
      deep: makeLeafMaterials(palettes.deep, bump),
      shoot: makeLeafMaterials(palettes.shoot, bump),
      bud: makeBudMaterials(palettes.bud.top),
      stalk: new THREE.MeshStandardMaterial({ color: "#7f9440", roughness: 0.65 }),
      shootStalk: new THREE.MeshStandardMaterial({ color: "#86b82c", roughness: 0.5 }),
    };
    // Young leaves are thin and bright - smooth surface, a soft glow as if light passes through
    const m = materials.shoot;
    m.top.bumpScale = 0.8;
    m.back.bumpScale = -0.8;
    m.top.emissive = new THREE.Color("#4f8a00");
    m.top.emissiveIntensity = 0.3;
    m.back.emissive = new THREE.Color("#4f8a00");
    m.back.emissiveIntensity = 0.25;
    return { geometries, shootLeaf, bud, petiole, stem, bump, materials };
  }, []);

  // Free GPU memory when the hero unmounts
  useEffect(
    () => () => {
      [...assets.geometries, assets.shootLeaf, assets.bud, assets.petiole, assets.stem].forEach((g) => g.dispose());
      assets.bump.dispose();
      const { stalk, shootStalk, ...leaves } = assets.materials;
      Object.values(leaves).forEach(({ top, back }) => {
        top.map?.dispose();
        back.map?.dispose();
        top.dispose();
        back.dispose();
      });
      stalk.dispose();
      shootStalk.dispose();
    },
    [assets],
  );

  const { geometries, shootLeaf, bud, petiole, stem, materials } = assets;

  const pick = (seed: number) => {
    const r = rand(seed, 20);
    if (r < 0.25) return materials.flush;
    if (r < 0.7) return materials.mature;
    return materials.deep;
  };

  return (
    <>
      {Array.from({ length: 36 }).map((_, i) => {
        const seed = i + 1;
        return (
          <Falling key={`leaf-${seed}`} seed={seed} scale={0.22 + rand(seed, 12) * 0.3}>
            <Leaf geometry={geometries[i % geometries.length]} materials={pick(seed)} petiole={petiole} stalk={materials.stalk} />
          </Falling>
        );
      })}

      {/* "Two leaves and a bud" - the young shoot tea pluckers pick */}
      {Array.from({ length: 5 }).map((_, i) => {
        const seed = 100 + i;
        return (
          <Falling key={`sprig-${seed}`} seed={seed} scale={0.3 + rand(seed, 12) * 0.14}>
            <mesh geometry={stem} material={materials.shootStalk} />
            {/* bud at the tip, standing straight up (pivot at its base) */}
            <group position={[0, 1.2, 0]} rotation={[0.05, 0, 0.06]}>
              <group position={[0, 0.75, 0]}>
                <mesh geometry={bud} material={materials.bud.top} />
                <mesh geometry={bud} material={materials.bud.back} />
              </group>
            </group>
            {/* upper young leaf - angled up to one side, sitting right against the stem */}
            <group position={[0, 0.45, 0]} rotation={[-0.2, 0.15, -0.5]} scale={0.85}>
              <group position={[0, 1, 0]}>
                <mesh geometry={shootLeaf} material={materials.shoot.top} />
                <mesh geometry={shootLeaf} material={materials.shoot.back} />
              </group>
            </group>
            {/* lower young leaf - angled up to the other side */}
            <group position={[0, -0.55, 0]} rotation={[0.25, -0.15, 0.85]} scale={0.9}>
              <group position={[0, 1, 0]}>
                <mesh geometry={shootLeaf} material={materials.shoot.top} />
                <mesh geometry={shootLeaf} material={materials.shoot.back} />
              </group>
            </group>
          </Falling>
        );
      })}
    </>
  );
}

export default function HeroScene() {
  return (
    <Canvas camera={{ position: [0, 0, 7], fov: 50 }} dpr={[1, 2]} gl={{ antialias: true }}>
      <hemisphereLight args={["#f3f7e0", "#1c3a20", 1.15]} />
      <directionalLight position={[4, 6, 5]} intensity={2.7} color="#fff1d0" />
      <directionalLight position={[-5, -2, 3]} intensity={0.6} color="#b5d343" />
      <TeaLeaves />
      <Sparkles count={60} scale={12} size={2.5} speed={0.25} color="#ffa91a" />
    </Canvas>
  );
}

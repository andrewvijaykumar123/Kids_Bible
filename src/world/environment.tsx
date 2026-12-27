"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  BackSide,
  BufferAttribute,
  Color,
  type DirectionalLight,
  type Group,
  type HemisphereLight,
  type LineSegments,
  type PlaneGeometry,
  type Points,
  type ShaderMaterial,
} from "three";
import type { GroundName, SceneSpec, SkyName } from "@/world/types";

export const SKIES: Record<SkyName, { top: string; bottom: string; light: string; power: number; fill: number }> = {
  dawn: { top: "#3d5a86", bottom: "#f6b98a", light: "#ffd3a1", power: 2.1, fill: 1 },
  day: { top: "#4f8fc4", bottom: "#d8ecef", light: "#fff3da", power: 2.6, fill: 1.2 },
  dusk: { top: "#2b3560", bottom: "#e58c6a", light: "#ffb27a", power: 1.8, fill: 0.9 },
  night: { top: "#070d22", bottom: "#27406a", light: "#9db8ff", power: 0.9, fill: 0.55 },
  storm: { top: "#111821", bottom: "#4b5a66", light: "#9fb2c4", power: 1, fill: 0.6 },
  void: { top: "#000004", bottom: "#0a1024", light: "#3a4a7a", power: 0.4, fill: 0.2 },
};

/** Seeded so scenery stays put between renders. */
function random(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const VERTEX = `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const FRAGMENT = `uniform vec3 top; uniform vec3 bottom; varying vec3 vPos;
void main(){ float h = clamp(normalize(vPos).y * 1.8 + 0.08, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, h), 1.0);
#include <colorspace_fragment>
}`;

export function Atmosphere({ sky, shadows, lightning }: { sky: SkyName; shadows: boolean; lightning: boolean }) {
  const material = useRef<ShaderMaterial>(null);
  const sun = useRef<DirectionalLight>(null);
  const fill = useRef<HemisphereLight>(null);
  const uniforms = useMemo(() => ({ top: { value: new Color("#000004") }, bottom: { value: new Color("#0a1024") } }), []);
  const target = useMemo(() => {
    const s = SKIES[sky];
    return { top: new Color(s.top), bottom: new Color(s.bottom), light: new Color(s.light), power: s.power, fill: s.fill };
  }, [sky]);

  useFrame(({ clock, scene }, delta) => {
    const k = Math.min(1, delta * 1.6);
    const shader = material.current?.uniforms;
    if (shader) {
      shader.top.value.lerp(target.top, k);
      shader.bottom.value.lerp(target.bottom, k);
      scene.fog?.color.copy(shader.bottom.value);
    }
    if (sun.current) {
      // One soft swell every few seconds; never a rapid flash.
      const flash = lightning ? Math.max(0, Math.sin(clock.elapsedTime * 1.1)) ** 30 * 1.6 : 0;
      sun.current.color.lerp(target.light, k);
      sun.current.intensity += (target.power + flash - sun.current.intensity) * Math.min(1, delta * 6);
    }
    if (fill.current) fill.current.intensity += (target.fill - fill.current.intensity) * k;
  });

  return (
    <>
      <fog attach="fog" args={["#0a1024", 18, 60]} />
      <mesh>
        <sphereGeometry args={[80, 32, 20]} />
        <shaderMaterial ref={material} side={BackSide} depthWrite={false} uniforms={uniforms} vertexShader={VERTEX} fragmentShader={FRAGMENT} />
      </mesh>
      <hemisphereLight ref={fill} args={["#dbe9ff", "#4a3a2a", 0.2]} />
      <directionalLight ref={sun} position={[6, 10, 5]} intensity={0.4} castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} />
    </>
  );
}

function Sea({ rough, detail }: { rough: number; detail: number }) {
  const geometry = useRef<PlaneGeometry>(null);
  const strength = useRef(rough);
  useFrame(({ clock }, delta) => {
    const positions = geometry.current?.attributes.position;
    if (!positions) return;
    strength.current += (rough - strength.current) * Math.min(1, delta);
    const t = clock.elapsedTime;
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      positions.setZ(i, (Math.sin(x * 0.55 + t * 1.7) + Math.cos(y * 0.7 + t * 1.3)) * strength.current);
    }
    positions.needsUpdate = true;
    geometry.current?.computeVertexNormals();
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
      <planeGeometry ref={geometry} args={[90, 90, detail, detail]} />
      <meshStandardMaterial color="#1d5873" roughness={0.18} metalness={0.45} />
    </mesh>
  );
}

const LAND: Record<Exclude<GroundName, "sea" | "none">, { base: string; hill: string; height: number }> = {
  hills: { base: "#6f9457", hill: "#587d48", height: 2.6 },
  garden: { base: "#66925a", hill: "#4c7748", height: 2 },
  road: { base: "#a68a62", hill: "#8c7352", height: 3 },
  valley: { base: "#a3905e", hill: "#7d7048", height: 4.6 },
};

function Land({ name }: { name: keyof typeof LAND }) {
  const style = LAND[name];
  const hills = useMemo(() => {
    const next = random(name.length * 977);
    return Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2 + next() * 0.3;
      const distance = 19 + next() * 12;
      return {
        at: [Math.cos(angle) * distance, -0.6, Math.sin(angle) * distance] as [number, number, number],
        size: [4 + next() * 5, style.height * (0.5 + next()), 4 + next() * 5] as [number, number, number],
      };
    });
  }, [name, style.height]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[60, 48]} />
        <meshStandardMaterial color={style.base} roughness={1} />
      </mesh>
      {name === "road" && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[60, 2.6]} />
          <meshStandardMaterial color="#cdb690" roughness={1} />
        </mesh>
      )}
      {hills.map((hill) => (
        <mesh key={hill.at.join()} position={hill.at} scale={hill.size}>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color={style.hill} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

export function Ground({ name, rough, detail }: { name: GroundName; rough: number; detail: number }) {
  if (name === "none") return null;
  return name === "sea" ? <Sea rough={rough} detail={detail} /> : <Land name={name} />;
}

function Scatter({ count, spread, floor, height, size, color }: { count: number; spread: number; floor: number; height: number; size: number; color: string }) {
  const points = useRef<Points>(null);
  const positions = useMemo(() => {
    const next = random(count + Math.round(height * 31));
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      data.set([(next() - 0.5) * spread, floor + next() * height, (next() - 0.5) * spread], i * 3);
    }
    return data;
  }, [count, spread, floor, height]);
  useFrame(({ clock }) => {
    if (points.current) points.current.rotation.y = clock.elapsedTime * 0.008;
  });
  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={color} size={size} sizeAttenuation transparent opacity={0.85} fog={false} />
    </points>
  );
}

function Rain({ count }: { count: number }) {
  const lines = useRef<LineSegments>(null);
  const positions = useMemo(() => {
    const next = random(4242);
    const data = new Float32Array(count * 6);
    for (let i = 0; i < count; i += 1) {
      const [x, y, z] = [(next() - 0.5) * 30, next() * 14, (next() - 0.5) * 24];
      data.set([x, y, z, x - 0.12, y - 0.55, z], i * 6);
    }
    return data;
  }, [count]);
  useFrame((_, delta) => {
    const attribute = lines.current?.geometry.attributes.position as BufferAttribute | undefined;
    if (!attribute) return;
    const data = attribute.array as Float32Array;
    for (let i = 0; i < data.length; i += 6) {
      let y = data[i + 1] - delta * 13;
      if (y < 0) y += 14;
      data[i + 1] = y;
      data[i + 4] = y - 0.55;
    }
    attribute.needsUpdate = true;
  });
  return (
    <lineSegments ref={lines} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#b9d3e8" transparent opacity={0.45} />
    </lineSegments>
  );
}

export function Effects({ effects = [], density }: { effects?: SceneSpec["effects"]; density: number }) {
  return (
    <>
      {effects.includes("stars") && <Scatter count={Math.round(600 * density)} spread={90} floor={8} height={30} size={0.22} color="#eef3ff" />}
      {effects.includes("motes") && <Scatter count={Math.round(120 * density)} spread={20} floor={0.4} height={5} size={0.06} color="#ffe6a8" />}
      {effects.includes("rain") && <Rain count={Math.round(900 * density)} />}
    </>
  );
}

/** Floats a boat and its passengers on the waves. */
export function Sway({ rough, children }: { rough: number; children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const strength = useRef(rough);
  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    strength.current += (rough - strength.current) * Math.min(1, delta);
    const t = clock.elapsedTime;
    group.current.position.y = 0.3 + Math.sin(t * 1.7) * strength.current * 0.9;
    group.current.rotation.z = Math.sin(t * 1.3) * strength.current * 0.35;
    group.current.rotation.x = Math.cos(t * 1.1) * strength.current * 0.2;
  });
  return <group ref={group}>{children}</group>;
}


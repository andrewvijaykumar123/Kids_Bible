"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { DoubleSide, type Group, type Mesh, type PointLight } from "three";
import type { PropKind, PropSpec } from "@/world/types";

function Mat({ color, glow = 0 }: { color: string; glow?: number }) {
  return <meshStandardMaterial color={color} roughness={0.85} emissive={color} emissiveIntensity={glow} />;
}

function Box({ size, at, color, turn }: { size: [number, number, number]; at: [number, number, number]; color: string; turn?: [number, number, number] }) {
  return (
    <mesh position={at} rotation={turn} castShadow receiveShadow>
      <boxGeometry args={size} />
      <Mat color={color} />
    </mesh>
  );
}

function Ball({ r, at, color, scale, glow }: { r: number; at: [number, number, number]; color: string; scale?: [number, number, number]; glow?: number }) {
  return (
    <mesh position={at} scale={scale} castShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <Mat color={color} glow={glow} />
    </mesh>
  );
}

function Post({ r, h, at, color, top = r, turn }: { r: number; h: number; at: [number, number, number]; color: string; top?: number; turn?: [number, number, number] }) {
  return (
    <mesh position={at} rotation={turn} castShadow>
      <cylinderGeometry args={[top, r, h, 10]} />
      <Mat color={color} />
    </mesh>
  );
}

function Animal({ body, head, size }: { body: string; head: string; size: number }) {
  return (
    <group scale={size}>
      <Ball r={0.42} at={[0, 0.55, 0]} color={body} scale={[1.35, 1, 1]} />
      <Ball r={0.22} at={[0.62, 0.82, 0]} color={head} />
      {[-0.3, 0.3].flatMap((x) => [-0.18, 0.18].map((z) => <Post key={`${x}${z}`} r={0.06} h={0.42} at={[x, 0.21, z]} color={head} />))}
    </group>
  );
}

function Flame({ at }: { at: [number, number, number] }) {
  const mesh = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const flicker = 1 + Math.sin(clock.elapsedTime * 11) * 0.08 + Math.sin(clock.elapsedTime * 23) * 0.05;
    mesh.current?.scale.set(1, flicker, 1);
    if (light.current) light.current.intensity = 9 * flicker;
  });
  return (
    <group position={at}>
      <mesh ref={mesh}>
        <coneGeometry args={[0.16, 0.45, 10]} />
        <meshBasicMaterial color="#ffb347" />
      </mesh>
      <pointLight ref={light} color="#ff9a3c" distance={9} />
    </group>
  );
}

function Flying({ children }: { children: React.ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.position.y = Math.sin(clock.elapsedTime * 1.4 + group.current.id) * 0.25;
  });
  return <group ref={group}>{children}</group>;
}

const SHAPES: Record<PropKind, () => React.ReactNode> = {
  boat: () => (
    <group>
      <Box size={[5, 0.25, 1.7]} at={[0, 0.2, 0]} color="#6b4428" />
      <Box size={[5, 0.6, 0.14]} at={[0, 0.55, 0.85]} color="#86592f" />
      <Box size={[5, 0.6, 0.14]} at={[0, 0.55, -0.85]} color="#86592f" />
      {[-2.75, 2.75].map((x) => <Box key={x} size={[0.7, 0.75, 1.2]} at={[x, 0.55, 0]} color="#7a4f2b" />)}
      <Post r={0.09} h={4} at={[1.6, 2.2, 0]} color="#5a3a22" />
      <mesh position={[1.6, 2.7, -0.05]}>
        <planeGeometry args={[0.12, 2.2]} />
        <meshStandardMaterial color="#e8dcc0" side={DoubleSide} />
      </mesh>
      <Box size={[0.16, 0.7, 1.3]} at={[1.6, 3.7, 0]} color="#e8dcc0" />
    </group>
  ),
  tree: () => (
    <group>
      <Post r={0.22} top={0.14} h={1.7} at={[0, 0.85, 0]} color="#6f4a2e" />
      <Ball r={0.85} at={[0, 2.1, 0]} color="#4f8a55" />
      <Ball r={0.6} at={[0.6, 1.8, 0.2]} color="#5c9a5e" />
      <Ball r={0.55} at={[-0.55, 1.85, -0.1]} color="#43784a" />
    </group>
  ),
  palm: () => (
    <group>
      <Post r={0.18} top={0.1} h={2.8} at={[0, 1.4, 0]} color="#8a6a45" />
      {[0, 1.25, 2.5, 3.75, 5].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.6, 2.75, Math.sin(a) * 0.6]} rotation={[0, -a, -0.35]} scale={[1.4, 0.08, 0.32]}>
          <sphereGeometry args={[0.55, 12, 8]} />
          <Mat color="#4f8a4a" />
        </mesh>
      ))}
    </group>
  ),
  rock: () => (
    <mesh position={[0, 0.35, 0]} scale={[1.2, 0.8, 1]} castShadow>
      <dodecahedronGeometry args={[0.6]} />
      <meshStandardMaterial color="#8b8175" roughness={1} flatShading />
    </mesh>
  ),
  stones: () => (
    <group>
      {[[0, 0], [0.22, 0.08], [-0.2, 0.12], [0.05, 0.24], [0.28, -0.16]].map(([x, z]) => (
        <Ball key={`${x}${z}`} r={0.09} at={[x, 0, z]} color="#b9b2a6" scale={[1.2, 0.6, 1]} />
      ))}
    </group>
  ),
  sheep: () => <Animal body="#f1ece0" head="#3b332c" size={0.9} />,
  donkey: () => (
    <group>
      <Animal body="#8d7d6c" head="#6f6154" size={1.4} />
      {[-0.1, 0.1].map((z) => <Post key={z} r={0.05} h={0.35} at={[0.85, 1.45, z]} color="#6f6154" />)}
    </group>
  ),
  lion: () => (
    <group>
      <Ball r={0.42} at={[0.8, 1, 0]} color="#8a5a24" />
      <Animal body="#c99a4a" head="#d6ab5c" size={1.25} />
    </group>
  ),
  bird: () => (
    <Flying>
      <Ball r={0.16} at={[0, 0, 0]} color="#f4f0e6" scale={[1.5, 1, 1]} />
      {[-1, 1].map((s) => <Box key={s} size={[0.25, 0.04, 0.6]} at={[0, 0.06, s * 0.32]} color="#d9d2c3" turn={[s * -0.35, 0, 0]} />)}
    </Flying>
  ),
  fish: () => (
    <Flying>
      <Ball r={0.22} at={[0, 0, 0]} color="#e58f4e" scale={[1.6, 0.9, 0.5]} />
      <mesh position={[-0.45, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.18, 0.25, 4]} />
        <Mat color="#d9773a" />
      </mesh>
    </Flying>
  ),
  house: () => (
    <group>
      <Box size={[3.4, 2.2, 2.2]} at={[0, 1.1, 0]} color="#cbb18a" />
      <Box size={[3.6, 0.2, 2.4]} at={[0, 2.3, 0]} color="#a98f6b" />
      <Box size={[0.7, 1.3, 0.05]} at={[-0.6, 0.65, 1.12]} color="#4a2f1c" />
      <mesh position={[0.8, 1.35, 1.13]}>
        <planeGeometry args={[0.55, 0.55]} />
        <meshBasicMaterial color="#ffd27a" />
      </mesh>
    </group>
  ),
  tomb: () => (
    <group>
      <Ball r={2.4} at={[0, 0, -0.6]} color="#8f867a" scale={[1.5, 1.15, 0.8]} />
      <mesh position={[0, 0.8, 1.35]}>
        <circleGeometry args={[0.85, 24]} />
        <meshBasicMaterial color="#1a1512" />
      </mesh>
    </group>
  ),
  boulder: () => (
    <mesh position={[0, 0.95, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[1, 1, 0.45, 18]} />
      <meshStandardMaterial color="#a49b8d" roughness={1} flatShading />
    </mesh>
  ),
  campfire: () => (
    <group>
      {[0, 1.05, 2.1].map((a) => <Post key={a} r={0.08} h={0.9} at={[0, 0.1, 0]} color="#5a3a22" turn={[Math.PI / 2, 0, a]} />)}
      <Flame at={[0, 0.38, 0]} />
    </group>
  ),
  lantern: () => (
    <group>
      <Ball r={0.13} at={[0, 0, 0]} color="#ffcc66" glow={1.6} />
      <pointLight color="#ffc46b" intensity={6} distance={7} />
    </group>
  ),
  flowers: () => (
    <group>
      {[[0, 0, "#f2c14e"], [0.4, 0.2, "#e8866d"], [-0.35, 0.3, "#f6f0ff"], [0.15, -0.35, "#a99ac1"], [-0.3, -0.2, "#f2c14e"]].map(([x, z, c]) => (
        <Ball key={`${x}${z}`} r={0.08} at={[x as number, 0.18, z as number]} color={c as string} glow={0.25} />
      ))}
    </group>
  ),
  stream: () => (
    <mesh rotation={[-Math.PI / 2, 0, 0.15]}>
      <planeGeometry args={[14, 1.1]} />
      <meshStandardMaterial color="#5fa8c0" roughness={0.15} metalness={0.3} />
    </mesh>
  ),
  tent: () => (
    <mesh position={[0, 1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[1.6, 2, 4]} />
      <meshStandardMaterial color="#b9895c" roughness={1} flatShading />
    </mesh>
  ),
  shelf: () => (
    <group>
      <Box size={[2.6, 2.2, 0.4]} at={[0, 1.1, -0.2]} color="#5d3b24" />
      {[0.45, 1.15, 1.85].flatMap((y) =>
        ["#a4473a", "#3f6f7d", "#d0a24c", "#5d7b52", "#7b648f", "#b86b4b", "#46586b"].map((c, i) => (
          <Box key={`${y}${i}`} size={[0.24, 0.5, 0.12]} at={[-0.93 + i * 0.31, y, 0.06]} color={c} />
        )),
      )}
    </group>
  ),
  sun: () => (
    <mesh>
      <sphereGeometry args={[1.3, 24, 18]} />
      <meshBasicMaterial color="#ffe1a0" fog={false} />
    </mesh>
  ),
  moon: () => (
    <mesh>
      <sphereGeometry args={[0.8, 24, 18]} />
      <meshBasicMaterial color="#e8eefc" fog={false} />
    </mesh>
  ),
};

export function Props({ items }: { items: PropSpec[] }) {
  const keyed = useMemo(() => items.map((item, index) => ({ item, key: `${item.kind}-${index}` })), [items]);
  return (
    <>
      {keyed.map(({ item, key }) => (
        <group key={key} position={item.at} rotation={[0, item.turn ?? 0, 0]} scale={item.scale ?? 1}>
          {SHAPES[item.kind]()}
        </group>
      ))}
    </>
  );
}

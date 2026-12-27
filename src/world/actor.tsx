"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimationMixer, type Group } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { ActorSpec } from "@/world/types";

// STAND-INS. These simple figures hold each character's place until the
// commissioned models are delivered; see public/models/README.md.
const ROBES: Record<string, string> = {
  jesus: "#efe6d2", peter: "#3f6f7d", "disciple-a": "#8a5a44", "disciple-b": "#5d7b52",
  david: "#b86b4b", goliath: "#4d5157", saul: "#7b3f52", soldier: "#77695a",
  traveller: "#8c7a55", samaritan: "#2f6b5f", priest: "#e4ddcf", levite: "#6d5f8a", innkeeper: "#8a6a45",
  "mary-magdalene": "#9a4f55", joanna: "#55688f", angel: "#fff6d8", shepherd: "#7d6648",
  adam: "#6f8556", eve: "#9a7a4f",
};

type Manifest = Record<string, string>;
let manifest: Promise<Manifest> | null = null;
const models = new Map<string, Promise<GLTF>>();

function loadManifest(): Promise<Manifest> {
  manifest ??= fetch("/models/manifest.json")
    .then((response) => (response.ok ? (response.json() as Promise<Manifest>) : {}))
    .catch(() => ({}));
  return manifest;
}

function useModel(id: string): GLTF | null {
  const [model, setModel] = useState<{ id: string; gltf: GLTF } | null>(null);
  useEffect(() => {
    let live = true;
    void loadManifest().then(async (entries) => {
      const url = entries[id];
      if (!url) return;
      if (!models.has(url)) models.set(url, new GLTFLoader().loadAsync(url));
      try {
        const gltf = await models.get(url)!;
        if (live) setModel({ id, gltf });
      } catch {
        models.delete(url);
      }
    });
    return () => {
      live = false;
    };
  }, [id]);
  return model?.id === id ? model.gltf : null;
}

function Delivered({ gltf, pose }: { gltf: GLTF; pose: string }) {
  const scene = useMemo(() => clone(gltf.scene), [gltf]);
  const mixer = useMemo(() => new AnimationMixer(scene), [scene]);
  useEffect(() => {
    const clip = gltf.animations.find((item) => item.name === pose) ?? gltf.animations[0];
    if (clip) mixer.clipAction(clip).reset().fadeIn(0.4).play();
    return () => {
      mixer.stopAllAction();
    };
  }, [gltf, mixer, pose]);
  useFrame((_, delta) => mixer.update(delta));
  return <primitive object={scene} />;
}

function Arm({ robe, skin, glow }: { robe: string; skin: string; glow: number }) {
  return (
    <>
      <mesh position={[0, -0.3, 0]} castShadow>
        <capsuleGeometry args={[0.065, 0.48, 4, 8]} />
        <meshStandardMaterial color={robe} roughness={0.9} emissive={robe} emissiveIntensity={glow} />
      </mesh>
      <mesh position={[0, -0.62, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color={skin} roughness={0.9} emissive={skin} emissiveIntensity={glow} />
      </mesh>
    </>
  );
}

function StandIn({ spec }: { spec: ActorSpec }) {
  const pose = spec.pose ?? "stand";
  const robe = ROBES[spec.id] ?? "#8a7a66";
  const skin = spec.glow ? "#fff3cf" : "#b98260";
  const glow = spec.glow ? 0.8 : 0;
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const body = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + spec.at[0];
    const swing = pose === "walk" ? Math.sin(t * 4) * 0.5 : pose === "run" ? Math.sin(t * 8) * 0.9 : 0;
    const raise = pose === "raise" ? -2.5 + Math.sin(t * 2) * 0.12 : 0;
    if (left.current) left.current.rotation.set(raise || swing, 0, 0.18);
    if (right.current) right.current.rotation.set(pose === "raise" ? raise : -swing, 0, -0.18);
    if (body.current) body.current.position.y = Math.sin(t * (pose === "run" ? 16 : 1.8)) * (pose === "run" ? 0.05 : 0.012);
  });

  const low = pose === "sit" || pose === "kneel";
  const material = (color: string) => <meshStandardMaterial color={color} roughness={0.9} emissive={color} emissiveIntensity={glow} />;

  return (
    <group rotation={pose === "lie" ? [0, 0, Math.PI / 2] : pose === "run" ? [0.2, 0, 0] : [0, 0, 0]} position={[pose === "lie" ? 0.8 : 0, 0, 0]}>
      <group ref={body} scale={[1, low ? 0.72 : 1, 1]}>
        <mesh position={[0, 0.62, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.36, 1.24, 14]} />
          {material(robe)}
        </mesh>
        <mesh position={[0, 1.22, 0]} scale={[1.25, 0.6, 1]} castShadow>
          <sphereGeometry args={[0.2, 14, 10]} />
          {material(robe)}
        </mesh>
        <mesh position={[0, 1.52, 0]} castShadow>
          <sphereGeometry args={[0.19, 20, 16]} />
          {material(skin)}
        </mesh>
        <mesh position={[0, 1.56, -0.05]} castShadow>
          <sphereGeometry args={[0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          {material(spec.glow ? "#fff3cf" : "#3a271b")}
        </mesh>
        <group ref={left} position={[-0.27, 1.2, 0]}>
          <Arm robe={robe} skin={skin} glow={glow} />
        </group>
        <group ref={right} position={[0.27, 1.2, 0]}>
          <Arm robe={robe} skin={skin} glow={glow} />
        </group>
      </group>
      {spec.glow && <pointLight position={[0, 1.3, 0.6]} color="#ffe6ad" intensity={7} distance={6} />}
    </group>
  );
}

export function Actor({ spec }: { spec: ActorSpec }) {
  const gltf = useModel(spec.id);
  return (
    <group position={spec.at} rotation={[0, spec.turn ?? 0, 0]} scale={spec.scale ?? 1}>
      {gltf ? <Delivered gltf={gltf} pose={spec.pose ?? "stand"} /> : <StandIn spec={spec} />}
    </group>
  );
}

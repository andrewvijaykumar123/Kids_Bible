"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { Actor } from "@/world/actor";
import { Atmosphere, Effects, Ground, Sway } from "@/world/environment";
import { Props } from "@/world/props";
import type { Tier } from "@/world/quality";
import type { SceneSpec } from "@/world/types";

function Camera({ scene, still }: { scene: SceneSpec; still: boolean }) {
  const look = useRef(new Vector3(0, 1, 0));
  const goal = useMemo(() => ({ at: new Vector3(...scene.camera.at), look: new Vector3(...scene.camera.look) }), [scene.camera]);
  const scratch = useRef(new Vector3());
  const portrait = useThree((state) => state.size.width < state.size.height);

  useFrame(({ camera, clock }, delta) => {
    // Pull back on tall screens so the whole staging stays in frame.
    const fov = portrait ? 62 : 42;
    if (camera instanceof PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const drift = still ? 0 : Math.sin(clock.elapsedTime * 0.14) * 0.5;
    const target = scratch.current.copy(goal.at).multiplyScalar(portrait ? 1.22 : 1);
    target.x += drift;
    const k = still ? 1 : 1 - Math.exp(-delta * 1.7);
    camera.position.lerp(target, k);
    look.current.lerp(goal.look, k);
    camera.lookAt(look.current);
  });
  return null;
}

/** Steps quality down when frames stay slow. */
function FrameWatch({ onSlow }: { onSlow: () => void }) {
  const stats = useRef({ frames: 0, time: 0, slow: 0 });
  useFrame((_, delta) => {
    const s = stats.current;
    if (delta > 0.5) return;
    s.frames += 1;
    s.time += delta;
    if (s.time < 2) return;
    s.slow = s.frames / s.time < 22 ? s.slow + 1 : 0;
    s.frames = 0;
    s.time = 0;
    if (s.slow >= 3) {
      s.slow = 0;
      onSlow();
    }
  });
  return null;
}

export default function WorldCanvas({
  scene,
  tier,
  reducedMotion,
  onSlow,
  onLost,
}: {
  scene: SceneSpec;
  tier: Exclude<Tier, "still">;
  reducedMotion: boolean;
  onSlow: () => void;
  onLost: () => void;
}) {
  const rough = scene.sky === "storm" ? 0.32 : scene.sky === "void" ? 0.02 : 0.07;
  const density = tier === "high" ? 1 : tier === "medium" ? 0.65 : 0.3;
  const afloat = scene.ground === "sea" && scene.props?.some((item) => item.kind === "boat");
  const sailing = afloat ? scene.props!.filter((item) => item.kind === "boat" || item.kind === "lantern") : [];
  const fixed = scene.props?.filter((item) => !sailing.includes(item)) ?? [];
  const actors = scene.actors?.map((actor, index) => <Actor key={`${actor.id}-${index}`} spec={actor} />);

  return (
    <Canvas
      key={tier}
      shadows={tier === "high"}
      dpr={tier === "high" ? [1, 2] : tier === "medium" ? [1, 1.5] : 0.85}
      camera={{ position: [0, 4, 14], fov: 42 }}
      gl={{ antialias: tier !== "low", powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onLost, { once: true })}
    >
      <Camera scene={scene} still={reducedMotion} />
      <FrameWatch onSlow={onSlow} />
      <Atmosphere sky={scene.sky} shadows={tier === "high"} lightning={!reducedMotion && Boolean(scene.effects?.includes("lightning"))} />
      <Ground name={scene.ground} rough={rough} detail={tier === "low" ? 40 : 90} />
      <Effects effects={scene.effects} density={density} />
      <Props items={fixed} />
      {afloat ? (
        <Sway rough={rough}>
          <Props items={sailing} />
          {actors}
        </Sway>
      ) : (
        actors
      )}
    </Canvas>
  );
}

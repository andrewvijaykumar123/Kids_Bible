export type MotionTier = "full" | "lite" | "minimal";

export interface TierInput {
  preference: "system" | "full" | "reduced" | "off";
  systemReduced: boolean;
  saveData: boolean;
  memoryGb: number | null;
  cores: number | null;
  tv: boolean;
}

/** Decides how rich animation may be: minimal = none, lite = CSS/SVG only, full = adds WebGL and particles. */
export function computeTier(input: TierInput): MotionTier {
  if (input.preference === "off" || input.preference === "reduced") return "minimal";
  if (input.preference === "system" && input.systemReduced) return "minimal";
  if (input.preference === "full") return input.tv ? "lite" : "full";
  if (input.tv || input.saveData) return "lite";
  if (input.memoryGb !== null && input.memoryGb <= 2) return "lite";
  if (input.cores !== null && input.cores <= 2) return "lite";
  return "full";
}

let webgl2: boolean | undefined;

export function hasWebGL2(): boolean {
  if (webgl2 !== undefined) return webgl2;
  try {
    webgl2 = Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    webgl2 = false;
  }
  return webgl2;
}

interface NavigatorHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

export function readDeviceHints(): Pick<TierInput, "saveData" | "memoryGb" | "cores" | "tv"> {
  const nav = navigator as Navigator & NavigatorHints;
  return {
    saveData: Boolean(nav.connection?.saveData),
    memoryGb: typeof nav.deviceMemory === "number" ? nav.deviceMemory : null,
    cores: typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : null,
    tv: window.matchMedia("(min-width: 1200px) and (hover: none), (min-width: 1200px) and (pointer: none)").matches,
  };
}

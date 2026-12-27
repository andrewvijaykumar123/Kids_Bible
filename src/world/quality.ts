export type Tier = "high" | "medium" | "low" | "still";

export interface DeviceHints {
  webgl2: boolean;
  cores: number;
  memory: number;
  saveData: boolean;
  touch: boolean;
  tv: boolean;
}

export function chooseTier(hints: DeviceHints): Tier {
  if (!hints.webgl2 || hints.saveData) return "still";
  if (hints.tv || hints.cores <= 4 || hints.memory <= 2) return "low";
  if (hints.touch || hints.cores < 8) return "medium";
  return "high";
}

export function lowerTier(tier: Tier): Tier {
  return tier === "high" ? "medium" : tier === "medium" ? "low" : "still";
}

export function detectHints(): DeviceHints {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const probe = document.createElement("canvas").getContext("webgl2");
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return {
    webgl2: Boolean(probe),
    cores: nav.hardwareConcurrency ?? 4,
    memory: nav.deviceMemory ?? 4,
    saveData: Boolean(nav.connection?.saveData),
    touch: window.matchMedia("(pointer: coarse)").matches,
    tv: /web0s|webos|tizen|smart-?tv|hbbtv|android tv|aft[a-z]/iu.test(nav.userAgent),
  };
}

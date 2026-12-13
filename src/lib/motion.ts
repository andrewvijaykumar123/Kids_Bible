export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN = [0.4, 0, 1, 1] as const;

export const MOTION = {
  instant: 0.12,
  fast: 0.2,
  standard: 0.32,
  scene: 0.52,
  celebration: 0.9,
} as const;

export function storyTransitionName(slug: string): string {
  return `story-${slug.replace(/[^a-z0-9-]/gi, "-")}`;
}

export function pageTurnOffset(direction: 1 | -1): number {
  return direction > 0 ? 22 : -22;
}

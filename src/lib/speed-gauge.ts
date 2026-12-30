export const GAUGE_MAX_SPEED = 60;

export function clampGaugeSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 0;
  return Math.min(GAUGE_MAX_SPEED, Math.max(0, speed));
}

export function getGaugeProgress(speed: number): number {
  return clampGaugeSpeed(speed) / GAUGE_MAX_SPEED;
}

/**
 * Returns a needle tip directly in SVG viewBox coordinates.
 * Progress 0 points left, 0.5 points up, and 1 points right.
 * This avoids CSS transform-origin differences between SVG renderers.
 */
export function getGaugeNeedleTip(
  progress: number,
  centerX: number,
  centerY: number,
  length: number
): { x: number; y: number } {
  const safeProgress = Number.isFinite(progress)
    ? Math.min(1, Math.max(0, progress))
    : 0;
  const angle = Math.PI + safeProgress * Math.PI;
  return {
    x: centerX + Math.cos(angle) * length,
    y: centerY + Math.sin(angle) * length,
  };
}

/** Tick angle in SVG degrees, travelling from the left end across the upper arc. */
export function getGaugeTickAngle(index: number): number {
  const safeIndex = Number.isFinite(index) ? Math.min(6, Math.max(0, Math.trunc(index))) : 0;
  return 180 + safeIndex * 30;
}

/** Smallest "nice" scale that leaves headroom above the given speed (MB/s). */
export function getScaleForSpeed(speed: number): number {
  const scales = [10, 25, 50, 100, 250, 500, 1000, 2000, 5000];
  return scales.find(scale => speed <= scale * 0.82) ?? 10000;
}

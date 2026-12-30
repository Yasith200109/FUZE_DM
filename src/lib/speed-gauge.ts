export const GAUGE_MAX_SPEED = 60;

export function clampGaugeSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 0;
  return Math.min(GAUGE_MAX_SPEED, Math.max(0, speed));
}

export function getGaugeProgress(speed: number): number {
  return clampGaugeSpeed(speed) / GAUGE_MAX_SPEED;
}

/** Rotation applied to a needle whose unrotated direction points straight up. */
export function getGaugeNeedleRotation(speed: number): number {
  return -90 + getGaugeProgress(speed) * 180;
}

/** Tick angle in SVG degrees, travelling from the left end across the upper arc. */
export function getGaugeTickAngle(index: number): number {
  const safeIndex = Number.isFinite(index) ? Math.min(6, Math.max(0, Math.trunc(index))) : 0;
  return 180 + safeIndex * 30;
}

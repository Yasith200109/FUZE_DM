import { describe, expect, it } from "vitest";
import {
  clampGaugeSpeed,
  getGaugeNeedleTip,
  getGaugeProgress,
  getGaugeTickAngle
} from "../src/lib/speed-gauge";

describe("analog speed gauge scale", () => {
  it("clamps values to the supported 0–60 MB/s range", () => {
    expect(clampGaugeSpeed(-4)).toBe(0);
    expect(clampGaugeSpeed(24.5)).toBe(24.5);
    expect(clampGaugeSpeed(90)).toBe(60);
    expect(clampGaugeSpeed(Number.NaN)).toBe(0);
    expect(clampGaugeSpeed(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("maps speed to a normalized arc progress", () => {
    expect(getGaugeProgress(0)).toBe(0);
    expect(getGaugeProgress(30)).toBe(0.5);
    expect(getGaugeProgress(60)).toBe(1);
    expect(getGaugeProgress(120)).toBe(1);
  });

  it("anchors the needle at the SVG hub and points left, up, and right", () => {
    const left = getGaugeNeedleTip(0, 160, 156, 100);
    const top = getGaugeNeedleTip(0.5, 160, 156, 100);
    const right = getGaugeNeedleTip(1, 160, 156, 100);

    expect(left.x).toBeCloseTo(60, 8);
    expect(left.y).toBeCloseTo(156, 8);
    expect(top.x).toBeCloseTo(160, 8);
    expect(top.y).toBeCloseTo(56, 8);
    expect(right.x).toBeCloseTo(260, 8);
    expect(right.y).toBeCloseTo(156, 8);
  });

  it("clamps needle progress and treats non-finite progress as zero", () => {
    expect(getGaugeNeedleTip(-1, 10, 20, 5).x).toBeCloseTo(5, 8);
    expect(getGaugeNeedleTip(2, 10, 20, 5).x).toBeCloseTo(15, 8);
    expect(getGaugeNeedleTip(Number.NaN, 10, 20, 5).x).toBeCloseTo(5, 8);
  });

  it("places seven evenly spaced ticks along the upper semicircle", () => {
    expect(getGaugeTickAngle(0)).toBe(180);
    expect(getGaugeTickAngle(3)).toBe(270);
    expect(getGaugeTickAngle(6)).toBe(360);
    expect(getGaugeTickAngle(-1)).toBe(180);
    expect(getGaugeTickAngle(99)).toBe(360);
  });
});

import { describe, expect, it } from "vitest";
import {
  clampGaugeSpeed,
  getGaugeNeedleRotation,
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

  it("moves the needle from the left endpoint through the top to the right endpoint", () => {
    expect(getGaugeNeedleRotation(0)).toBe(-90);
    expect(getGaugeNeedleRotation(30)).toBe(0);
    expect(getGaugeNeedleRotation(60)).toBe(90);
  });

  it("places seven evenly spaced ticks along the upper semicircle", () => {
    expect(getGaugeTickAngle(0)).toBe(180);
    expect(getGaugeTickAngle(3)).toBe(270);
    expect(getGaugeTickAngle(6)).toBe(360);
    expect(getGaugeTickAngle(-1)).toBe(180);
    expect(getGaugeTickAngle(99)).toBe(360);
  });
});

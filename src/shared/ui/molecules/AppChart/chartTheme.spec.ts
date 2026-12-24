import { describe, it, expect } from "vitest";
import { mixColor } from "./chartTheme";

describe("mixColor", () => {
  it("비율만큼 두 색을 섞고 짧은 표기도 읽는다", () => {
    expect(mixColor("#ffffff", "#000000", 0)).toBe("#ffffff");
    expect(mixColor("#fff", "#000000", 1)).toBe("#000000");
    expect(mixColor("#000000", "#0a6400", 0.5)).toBe("#053200");
  });
});

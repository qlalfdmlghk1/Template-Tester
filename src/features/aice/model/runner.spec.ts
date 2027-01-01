import { describe, expect, it } from "vitest";
import { cleanCode, isSameCode } from "./runner";

describe("쓴 코드 정리", () => {
  it("휴대폰 키보드가 바꾼 따옴표를 되돌린다", () => {
    expect(cleanCode("df[‘age’]  ")).toBe("df['age']");
  });
  it("띄어쓰기, 빈 줄, 주석, 따옴표는 달라도 같다", () => {
    expect(isSameCode('y=df["churn"] # 정답\n', "\ny = df['churn']")).toBe(true);
    expect(isSameCode("y = df['churns']", "y = df['churn']")).toBe(false);
  });
});

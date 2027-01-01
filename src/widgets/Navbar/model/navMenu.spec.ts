import { describe, expect, it } from "vitest";
import { getEntryItems, isEntryActive, isItemActive, navMenu } from "./navMenu";

const daily = navMenu.find(({ id }) => id === "today")!;
const getActive = (pathname: string, search: string) => getEntryItems(daily).filter((item) => isItemActive({ pathname, search }, item)).map(({ label }) => label);

describe("메뉴", () => {
  it("보고 있는 탭만 강조하고, 탭이 적혀 있지 않으면 처음 탭을 강조한다", () => {
    expect(getActive("/today", "?tab=week")).toEqual(["주간 계획"]);
    expect(getActive("/today", "")).toEqual(["오늘"]);
    expect(getActive("/theory", "?tab=week")).toEqual([]);
  });
  it("어느 탭을 보든 상위 메뉴를 강조한다", () => {
    expect(isEntryActive(daily, "/today")).toBe(true);
    expect(isEntryActive(daily, "/interview")).toBe(false);
  });
});

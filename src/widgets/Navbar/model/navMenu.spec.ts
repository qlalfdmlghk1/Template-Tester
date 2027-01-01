import { describe, expect, it } from "vitest";
import { getLinkGroups, isSectionActive, navMenu } from "./navMenu";

const find = (id: string) => navMenu.find((section) => section.id === id)!;
const getActive = (id: string, pathname: string, search = "") =>
  getLinkGroups(find(id), { pathname, search }).flatMap(({ links }) => links.filter(({ isActive }) => isActive).map(({ label }) => label));

describe("메뉴", () => {
  it("보고 있는 탭만 강조하고, 탭이 적혀 있지 않으면 처음 탭을 강조한다", () => {
    expect(getActive("today", "/today", "?tab=week")).toEqual(["Weekly"]);
    expect(getActive("today", "/today")).toEqual(["Today"]);
    expect(getActive("today", "/theory", "?tab=week")).toEqual([]);
  });
  it("어느 탭을 보든 상위 메뉴를 강조한다", () => {
    expect(navMenu.filter((section) => isSectionActive("/aice", section)).map(({ id }) => id)).toEqual(["written"]);
    expect(isSectionActive("/interview", find("today"))).toBe(false);
  });
  it("CS와 자격증은 한 메뉴에서 이름을 붙여 나누고, 같은 이름의 탭을 헷갈리지 않는다", () => {
    expect(getLinkGroups(find("written"), { pathname: "/", search: "" }).map(({ title }) => title)).toEqual(["CS", "AICE"]);
    expect(getActive("written", "/aice", "?tab=book")).toEqual(["암기장"]);
  });
  it("지원 현황과 기업 조사를 함께 강조하지 않는다", () => {
    expect(getActive("company", "/companies/research/1")).toEqual(["기업 조사"]);
    expect(getActive("company", "/companies")).toEqual(["지원 현황"]);
  });
});

import { describe, expect, it } from "vitest";
import { addDaysToDateKey } from "@/shared/lib/date";
import { getDailyProgress } from "./dailyProgress";
import { PLANNED_PROBLEMS } from "./codingPlan";
import { getWeek } from "@/shared/lib/date";
import { getOutlook } from "./outlook";
import { getDaysBetween } from "./pace";

const WED = "2026-12-30";
const { plan } = getDailyProgress({ week: getWeek(WED), todayKey: WED, jsTest: null, solved: [], problems: PLANNED_PROBLEMS });
const at = (dateKey: string) => plan.filter((day) => day.dateKey <= dateKey).at(-1)!.total;
const get = (todayKey: string, percent: number) => getOutlook({ todayKey, percent, plan })!;

describe("지금 페이스로 어디까지 할 수 있는지", () => {
  it("계획한 만큼 했으면 원래 날에 끝나고 두 칸이 같다", () => {
    const outlook = get(WED, at(WED));
    expect(outlook).toMatchObject({ leadDays: 0, finishOn: outlook.planEnd });
    outlook.rows.forEach((row) => expect(row.pace).toBe(row.plan));
    expect(outlook.rows.slice(0, 2).map((row) => row.plan)).toEqual(["JS 문법 2일차", "JS 재시험"]);
  });
  it("오늘 몫을 아직 안 했어도 느린 것이 아니다", () => {
    expect(get(WED, at("2026-12-29"))).toMatchObject({ leadDays: 0, finishOn: get(WED, at(WED)).planEnd });
    // 일요일에는 할 것이 없어, 월요일 아침에도 밀린 것이 아니다
    expect(get("2027-01-04", at("2027-01-02")).leadDays).toBe(0);
    expect(get("2027-01-03", at("2027-01-02")).leadDays).toBe(0);
  });
  it("내일 몫까지 했으면 하루 앞서고 더 멀리 간다", () => {
    const outlook = get(WED, at("2026-12-31"));
    expect(outlook.leadDays).toBe(1);
    expect(outlook.rows[0]).toEqual({ label: "오늘", plan: "JS 문법 2일차", pace: "JS 문법 3일차" });
    expect(outlook.rows[1].pace).toMatch(/^코드트리 \d+문제$/);
    // 사흘에 나흘치를 하는 속도
    expect(getDaysBetween(outlook.finishOn, outlook.planEnd)).toBeGreaterThan(7);
  });
  it("밀렸으면 며칠 밀렸는지와 늦어지는 날을 안다", () => {
    const outlook = get(WED, at("2026-12-28"));
    expect(outlook.leadDays).toBe(-1);
    expect(outlook.finishOn > outlook.planEnd).toBe(true);
    // 하루 이틀로 터무니없이 늦게 내다보지 않는다
    expect(outlook.finishOn <= addDaysToDateKey(WED, 2 * 60)).toBe(true);
  });
  it("하루치를 더 하면 얼마나 빨라지는지 안다", () => {
    expect(get(WED, at(WED)).boostOn).toBe(get(WED, at("2026-12-31")).finishOn);
    // 오늘 몫은 해도 계획대로일 뿐이다
    expect(get(WED, at("2026-12-29")).boostOn).toBeNull();
  });
  it("시작 전이거나 다 했으면 내다보지 않는다", () => {
    expect([getOutlook({ todayKey: WED, percent: 0, plan }), getOutlook({ todayKey: WED, percent: 100, plan })]).toEqual([null, null]);
  });
});

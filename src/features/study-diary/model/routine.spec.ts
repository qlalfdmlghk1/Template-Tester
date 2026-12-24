import { describe, it, expect } from "vitest";
import { getWeek } from "@/shared/lib/date";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay, StudySession, TaskKind } from "@/entities/study-day/model/study-day.type";
import type { WrongNote } from "@/entities/wrong-note/model/wrong-note.type";
import {
  DEFAULT_PLAN, formatClock, getAvailability, getDoneKinds, getMonthReview, getPlan, getRemainingKinds, getRetryNotes, getSessionEnd, getTask, getWeekMessage, getWeekStatus, getWeekToCheck,
} from "./routine";

// 2026-12-21(월) ~ 12-27(일)
const [MON, TUE, WED, THU, FRI, SAT] = getWeek("2026-12-21");
const at = (text: string) => Date.parse(`${text}+09:00`);
const session = (patch: Partial<StudySession> = {}): StudySession => ({
  id: "s", kind: "retry", label: "", target: null, startedAt: at(`${MON}T23:00:00`), endsAt: at(`${TUE}T00:00:00`), endedAt: at(`${TUE}T00:00:00`), ...patch,
});
const toMap = (days: StudyDay[]) => new Map(days.map((day) => [day.dateKey, day]));
const day = (dateKey: string, patch: Partial<StudyDay>) => ({ ...createStudyDay(dateKey), ...patch });

describe("이번 주 상태", () => {
  const status = (today: string, studied: string[], days: StudyDay[] = []) =>
    getWeekStatus(getWeek(MON), toMap(days), new Set(studied), today);
  const off = (dateKey: string) => day(dateKey, { availability: "off" });

  it.each([
    ["월요일 0회", MON, [], [], 4, 1, "이번 주에 1일 더 쉴 수 있어요"],
    ["약속 하루", MON, [], [off(THU)], 4, 0, "앞으로 4일 하면 4일을 채워요"],
    ["약속 이틀이면 목표를 낮춘다", MON, [], [off(TUE), off(THU)], 3, 0, "앞으로 3일 하면 3일을 채워요"],
    ["월요일에 쉰 화요일", TUE, [], [], 4, 0, "앞으로 4일 하면 4일을 채워요"],
    ["4회를 채운 금요일", FRI, [MON, TUE, WED, THU], [], 4, 1, "이번 주는 다 채웠어요. 이제 쉬어도 돼요"],
    ["1회만 한 목요일", THU, [MON], [], 4, -1, "이번 주는 3일까지 채울 수 있어요"],
    ["하나도 못 하고 맞은 주말", SAT, [], [], 4, -4, "월요일에 새로 시작해요"],
  ])("%s", (_, today, studied, days, goal, restLeft, message) => {
    const result = status(today, studied, days);
    expect(result).toMatchObject({ goal, restLeft });
    expect(getWeekMessage(result)).toBe(message);
  });

  it("오늘은 쉬기를 누르면 남은 날에서 뺀다", () => {
    expect(status(MON, [], [day(MON, { isRested: true })])).toMatchObject({ remaining: 4, restLeft: 0 });
  });
  it("어려운 날에 공부했으면 채운 날로 센다", () => {
    expect(status(FRI, [THU], [off(THU), off(TUE)])).toMatchObject({ goal: 4, filled: 1 });
  });
});

describe("끝낼 시간", () => {
  const end = (dateKey: string, now: string) => formatClock(getSessionEnd(dateKey, getAvailability(dateKey, new Map()), at(now)));

  it("요일마다 정한 시간에 끝난다", () => {
    expect(end(MON, `${MON}T23:00:00`)).toBe("밤 12시");
    expect(end(MON, `${MON}T23:20:00`)).toBe("밤 12시");
    expect(end(WED, `${WED}T23:30:00`)).toBe("밤 12시 30분");
    expect(end(FRI, `${FRI}T23:00:00`)).toBe("새벽 1시");
    expect(end(SAT, `${SAT}T14:00:00`)).toBe("오후 4시");
  });
  it("일찍 시작하면 길이만큼, 너무 늦으면 30분만 한다", () => {
    expect(end(MON, `${MON}T20:00:00`)).toBe("밤 9시");
    expect(end(MON, `${TUE}T00:10:00`)).toBe("밤 12시 40분");
  });
});

describe("할 일", () => {
  const note = (id: string, date: string, result = "wrong") => ({ id, date, result, title: id }) as WrongNote;

  it("지난 주말에 틀린 문제를 먼저, 이미 다시 푼 문제는 빼고 고른다", () => {
    const notes = [note("최근", "2026-12-18"), note("토", "2026-12-19"), note("맞음", "2026-12-20", "correct"), note("푼것", "2026-12-20"), note("이번주", TUE)];
    const days = [day("2026-12-16", { sessions: [session({ target: "푼것" })] })];
    expect(getRetryNotes(notes, days, MON).map((item) => item.id)).toEqual(["토", "최근"]);
  });
  const source = { plan: DEFAULT_PLAN, done: [] as TaskKind[], retryNotes: [] as WrongNote[], csDueCount: 0, questions: [], topics: [] as string[], days: [] as StudyDay[], monday: MON };

  it("다시 풀 오답이 없으면 새 문제를 준다", () => {
    const retryNotes = [note("하나", "2026-12-19")];
    expect(getTask("retry", { ...source, retryNotes }).detail).toBe("하나");
    expect(getTask("retry", { ...source, retryNotes, done: ["retry"] }).label).toBe("새 코테 풀기");
  });
  it("오늘 풀 CS 오답이 없으면 다시 풀기로 잡힌 것 다음 코테 오답을 준다", () => {
    const retryNotes = [note("하나", "2026-12-19"), note("둘", "2026-12-18")];
    expect(getTask("cs", { ...source, retryNotes, csDueCount: 3 })).toMatchObject({ label: "CS 오답 풀기", path: "/theory/review" });
    expect(getTask("cs", { ...source, retryNotes })).toMatchObject({ kind: "cs", detail: "둘" });
  });
  it("면접 질문을 개념보다 먼저, 두 번째에는 다음 것을 주고, 연습한 것은 2주 동안 쉰다", () => {
    const question = { id: "q1", question: "이벤트 루프란?", companyId: "c1", companyName: "가온" };
    const talk = { ...source, questions: [question], topics: ["정규화", "SQL"] };
    expect(getTask("explain", talk)).toMatchObject({ target: "q1", detail: "이벤트 루프란? (가온)", path: "/companies/research/c1" });
    expect(getTask("explain", { ...talk, done: ["explain"] }).target).toBe("정규화");
    const days = [day("2026-12-16", { sessions: [session({ target: "q1" })] }), day("2026-12-17", { sessions: [session({ target: "정규화" })] })];
    expect(getTask("explain", { ...talk, days }).target).toBe("SQL");
  });
  it("끝낸 것만 세고, 시작 없이 한 코테와 CS 복습도 하나씩 친다", () => {
    const days = [
      day(MON, { sessions: [session()] }),
      day(TUE, { sessions: [session({ kind: "explain", endedAt: null, endsAt: at(`${WED}T00:00:00`) })] }),
      day(WED, { csReviewed: 5 }),
    ];
    const kinds = (now: string) => getDoneKinds(getWeek(MON), toMap(days), new Set([MON, WED]), at(now));
    expect(kinds(`${TUE}T23:30:00`)).toEqual(["retry", "new", "cs"]);
    expect(kinds(`${WED}T00:00:00`)).toEqual(["retry", "explain", "new", "cs"]);
  });
  it("구성에서 끝낸 만큼만 뺀다", () => {
    expect(getRemainingKinds(["cs", "new", "cs"], ["cs", "retry"])).toEqual(["new", "cs"]);
  });
  it("고르지 않은 주는 가장 최근 구성을 잇고, 다음 주 구성은 이번 주에 쓰지 않는다", () => {
    const days = [day("2026-12-07", { plan: ["new"] }), day("2026-12-14", { plan: ["cs", "cs"] }), day("2026-12-28", { plan: ["explain"] })];
    expect(getPlan(MON, days)).toEqual(["cs", "cs"]);
    expect(getPlan(MON, [])).toEqual(DEFAULT_PLAN);
  });
});

describe("약속 체크와 월말", () => {
  it("일요일 저녁 6시부터 월요일 저녁 6시 전까지만 묻는다", () => {
    expect(getWeekToCheck(at("2026-12-20T17:59:00"))).toBeNull();
    expect(getWeekToCheck(at("2026-12-20T18:00:00"))).toBe(MON);
    expect(getWeekToCheck(at("2026-12-21T17:59:00"))).toBe(MON);
    expect(getWeekToCheck(at("2026-12-21T18:00:00"))).toBeNull();
  });
  it("끝낼 시간을 넘긴 날은 지킨 날에서 뺀다", () => {
    const days = [day(MON, { sessions: [session()] }), day(TUE, { sessions: [session({ endedAt: at(`${TUE}T01:00:00`) })] })];
    expect(getMonthReview(days, new Set([MON, TUE, "2026-11-30"]), FRI)).toEqual({ studiedDays: 2, startedDays: 2, onTimeDays: 1 });
  });
});

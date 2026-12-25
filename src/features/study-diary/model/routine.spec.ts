import { addDaysToDateKey } from "@/shared/lib/date";
import { describe, it, expect } from "vitest";
import { getWeek } from "@/shared/lib/date";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay, StudySession, TaskKind } from "@/entities/study-day/model/study-day.type";
import type { WrongNote } from "@/entities/wrong-note/model/wrong-note.type";
import {
  DEFAULT_PLAN, canLighten, fitSteps, formatClock, formatMinutes, getPlannedMinutes, getAvailability, getDoneKinds, getFill, getFillBlock, getLightBlock, getMadeUpDates, getMonthReview, getPlan, getRemainingKinds, getRetryNotes, getSessionEnd, getStudyHours, getTask, getTaskBlock, getTotalMinutes, getWeekMessage, getWeekPlan, getWeekStatus, getWeekToCheck, getWeekendBlock, isBedtime, isFillOver, toggleStep,
} from "./routine";

// 2026-12-21(월) ~ 12-27(일)
const [MON, TUE, WED, THU, FRI, SAT] = getWeek("2026-12-21");
const at = (text: string) => Date.parse(`${text}+09:00`);
const session = (patch: Partial<StudySession> = {}): StudySession => ({
  id: "s", kind: "retry", label: "", target: null, startedAt: at(`${MON}T23:00:00`), endsAt: at(`${TUE}T00:00:00`), endedAt: at(`${TUE}T00:00:00`), steps: [], isFill: false, makeupFor: null, ...patch,
});
const toMap = (days: StudyDay[]) => new Map(days.map((day) => [day.dateKey, day]));
const day = (dateKey: string, patch: Partial<StudyDay>) => ({ ...createStudyDay(dateKey), ...patch });

describe("이번 주 상태", () => {
  const status = (today: string, studied: string[], days: StudyDay[] = []) =>
    getWeekStatus(getWeek(MON), toMap(days), new Set(studied), today);
  const off = (dateKey: string) => day(dateKey, { availability: "off" });

  it.each([
    ["월요일 0회", MON, [], [], 5, "5일 더 하면 이번 주 계획을 다 해요"],
    ["쉬기로 한 날은 계획에서 뺀다", MON, [], [off(THU)], 4, "4일 더 하면 이번 주 계획을 다 해요"],
    ["못 한 화요일은 금요일에 채운다", WED, [MON], [], 5, "못 한 날은 금요일에 채워요"],
    ["금요일을 쉬면 채울 수 없다", WED, [MON], [off(FRI)], 4, "이번 주 3일까지 할 수 있어요"],
    ["다 한 금요일", FRI, [MON, TUE, WED, THU, FRI], [], 5, "이번 주 계획을 다 했어요!"],
    ["하나도 못 하고 맞은 주말", SAT, [], [], 5, "월요일에 새로 시작해요"],
  ])("%s", (_, today, studied, days, goal, message) => {
    const result = status(today, studied, days);
    expect(result.goal).toBe(goal);
    expect(getWeekMessage(result)).toBe(message);
  });

  it("금요일 밤 12시가 지나면 더 채울 수 없다", () => {
    expect(isFillOver(FRI, toMap([]), at(`${FRI}T23:59:00`))).toBe(false);
    expect(isFillOver(FRI, toMap([]), at(`${SAT}T00:00:00`))).toBe(true);
    expect(isFillOver(THU, toMap([]), at(`${FRI}T00:30:00`))).toBe(false);
  });
  it("쉬기로 한 날에 공부했으면 채운 날로 센다", () => {
    expect(status(FRI, [THU], [off(THU), off(TUE)])).toMatchObject({ goal: 4, filled: 1 });
  });
});

describe("가벼운 날과 금요일 채우기", () => {
  const week = getWeek(MON);
  const fill = (studied: string[], days: StudyDay[] = [], today = FRI) => getFill(week, toMap(days), new Set(studied), today, ["retry"]);

  it("금요일에는 못 한 보통 날을 먼저, 그다음 가벼운 날을 채우고, 없으면 면접 대비를 한다", () => {
    expect(fill([MON, THU])).toEqual({ kind: "retry", makeupFor: TUE });
    expect(fill([MON, TUE, THU])).toEqual({ kind: "cs", makeupFor: WED });
    expect(fill([MON, TUE, WED, THU])).toEqual({ kind: "explain", makeupFor: null });
  });
  it("금요일이 아니거나, 가볍게 바꿨거나, 이미 채웠으면 없다", () => {
    expect(fill([], [], THU)).toBeNull();
    expect(fill([], [day(FRI, { availability: "light" })])).toBeNull();
    expect(fill([], [day(FRI, { sessions: [session({ isFill: true })] })])).toBeNull();
  });
  it("채우기를 마쳐야 못 한 날이 채워진다", () => {
    const days = [day(FRI, { sessions: [session({ isFill: true, makeupFor: TUE, endedAt: null, endsAt: at(`${SAT}T00:00:00`) })] })];
    expect(getMadeUpDates(days, at(`${FRI}T23:30:00`))).toEqual([]);
    expect(getMadeUpDates(days, at(`${SAT}T00:00:00`))).toEqual([TUE]);
  });
  it("당일에는 한 주에 한 번만 보통 날을 가볍게 바꾼다", () => {
    expect(canLighten(week, toMap([]), MON)).toBe(true);
    expect(canLighten(week, toMap([]), WED)).toBe(false);
    expect(canLighten(week, toMap([]), SAT)).toBe(true);
    expect(canLighten(week, toMap([day(MON, { availability: "light", isLightened: true })]), TUE)).toBe(false);
  });
});

describe("끝낼 시간", () => {
  const end = (dateKey: string, now: string, minutes = 60) => formatClock(getSessionEnd(dateKey, getAvailability(dateKey, new Map()), minutes, at(now)));

  it("평일은 밤 12시를 넘기지 않는다", () => {
    expect(end(MON, `${MON}T23:00:00`)).toBe("밤 12시");
    expect(end(MON, `${MON}T23:20:00`)).toBe("밤 12시");
    expect(end(FRI, `${FRI}T22:00:00`)).toBe("밤 11시");
    expect(end(SAT, `${SAT}T14:00:00`, 120)).toBe("오후 4시");
  });
  it("일찍 시작하면 길이만큼, 너무 늦으면 30분만 한다", () => {
    expect(end(MON, `${MON}T20:00:00`)).toBe("밤 9시");
    expect(end(MON, `${TUE}T00:10:00`)).toBe("밤 12시 40분");
  });
  it("요일마다 시작 시각이 다르다", () => {
    const start = (dateKey: string) => formatClock(getStudyHours(dateKey, getAvailability(dateKey, new Map()))!.startsAt);
    expect([MON, WED, FRI].map(start)).toEqual(["밤 11시", "밤 11시 30분", "밤 10시"]);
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

  it("다시 풀 오답이 없으면 코드트리에서 고르게 한다", () => {
    const retryNotes = [note("하나", "2026-12-19")];
    expect(getTask("retry", { ...source, retryNotes }).detail).toBe("하나");
    expect(getTask("retry", { ...source, retryNotes, done: ["retry"] }).label).toBe("풀었던 코테 다시 풀기");
  });
  it("오늘 풀 CS 오답이 없으면 다시 풀기로 잡힌 것 다음 코테 오답을 준다", () => {
    const retryNotes = [note("하나", "2026-12-19"), note("둘", "2026-12-18")];
    expect(getTask("cs", { ...source, retryNotes, csDueCount: 3 })).toMatchObject({ label: "CS 오답 풀기", path: "/theory/review" });
    expect(getTask("cs", { ...source, plan: ["retry", "cs"], retryNotes })).toMatchObject({ kind: "cs", detail: "둘" });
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

describe("공부 순서", () => {
  const source = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 2, questions: [], topics: ["정규화"], days: [], monday: MON };
  const minutes = (steps: { minutes: number }[]) => steps.map((step) => step.minutes);

  it("보통 날은 10·40·10분이고, 떠올리기는 본 공부와 겹치지 않는다", () => {
    expect(minutes(getTaskBlock("new", source).steps)).toEqual([10, 40, 10]);
    expect(getTaskBlock("new", source).steps[0].label).toBe("CS 오답 떠올리기");
    expect(getTaskBlock("cs", source).steps[0].label).toBe("말로 답해 보기: 정규화");
    expect(getTaskBlock("explain", { ...source, csDueCount: 0 }).steps[0].label).toBe("지난번에 푼 문제 떠올리기");
  });
  it("시간이 모자라면 남기기를 빼고 본 공부를 줄인다", () => {
    const { steps } = getTaskBlock("new", source);
    expect(minutes(fitSteps(steps, 60))).toEqual([10, 40, 10]);
    expect(minutes(fitSteps(steps, 45))).toEqual([10, 25, 10]);
    expect(minutes(fitSteps(steps, 30))).toEqual([10, 20]);
    expect(minutes(fitSteps(getFillBlock({ kind: "new", makeupFor: TUE }, source).steps, 30))).toEqual([30]);
  });
  it("주말은 2시간이고, AICE 시험이 가까우면 AICE만, 끝나면 뺀다", () => {
    const labels = (dateKey: string) => getWeekendBlock(dateKey, source).steps.map((step) => step.label).join();
    for (const dateKey of [SAT, "2026-12-27", "2027-02-20", "2027-04-03", "2027-04-04"]) {
      expect(getTotalMinutes(getWeekendBlock(dateKey, source).steps)).toBe(120);
    }
    expect(labels(SAT)).toBe("코테 2문제 풀기,AICE 모델링 연습하기");
    expect(labels("2027-02-20")).not.toContain("코테");
    expect(labels("2027-04-04")).not.toContain("AICE");
  });
  it("새벽 1시부터 다음 날 새벽 5시까지는 잘 시간이다", () => {
    expect(isBedtime(MON, at(`${TUE}T00:59:00`))).toBe(false);
    expect(isBedtime(MON, at(`${TUE}T01:00:00`))).toBe(true);
  });
  it("모두 체크하면 마치고, 시간이 남았을 때 풀면 이어서 한다", () => {
    const now = at(`${MON}T23:30:00`);
    let running = session({ steps: getTaskBlock("new", source).steps, endedAt: null });
    running = toggleStep(toggleStep(running, 0, now), 1, now);
    expect(running.endedAt).toBeNull();
    const finished = toggleStep(running, 2, now);
    expect(finished.endedAt).toBe(now);
    expect(toggleStep(finished, 0, now).endedAt).toBeNull();
    expect(toggleStep(finished, 0, finished.endsAt).endedAt).toBe(now);
  });
});

describe("주간 계획", () => {
  const taskSource = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: MON };
  const titles = (todayKey: string, studied: string[], remaining: TaskKind[], days: StudyDay[] = []) =>
    getWeekPlan(getWeek(MON), { days: toMap(days), studied: new Set(studied), filledDates: new Set(studied), todayKey, now: at(`${todayKey}T12:00:00`), remaining, taskSource }).map(
      ({ status, tasks }) => tasks.map((task) => task.label).join(", ") || status,
    );

  it("보통 날에 남은 공부를 차례로 놓고, 수요일은 가볍게, 금요일은 면접 대비를 더한다", () => {
    expect(titles(MON, [], DEFAULT_PLAN).slice(0, 5)).toEqual([
      "틀린 코테 다시 풀기", "새 코테 풀기", "오답 떠올리기", "틀린 코테 다시 풀기", "새 코테 풀기, 면접 대비하기",
    ]);
  });
  it("지난 날은 한 공부를 적고, 못 한 날이 있으면 금요일에 채운다", () => {
    const days = [day(MON, { sessions: [session({ label: "토마토" })] }), day(THU, { availability: "off" })];
    expect(titles(WED, [MON], ["new"], days).slice(0, 5)).toEqual(["토마토", "missed", "오답 떠올리기", "off", "새 코테 풀기, 못 한 날 채우기"]);
  });
});

describe("주말 약속", () => {
  const week = Array.from({ length: 7 }, (_, index) => addDaysToDateKey(MON, index));
  it("쉬기로 한 주말은 목표에서 빼고, 평일에 가볍게 바꿨어도 주말에 한 번 바꿀 수 있다", () => {
    const days = toMap([day(SAT, { availability: "off" }), day(MON, { availability: "light", isLightened: true })]);
    expect(getWeekStatus(week, days, new Set(), MON)).toMatchObject({ weekendGoal: 1, weekendFilled: 0 });
    expect(canLighten(week, days, addDaysToDateKey(SAT, 1))).toBe(true);
  });
  it("가벼운 주말은 30분, AICE만 하는 기간에는 모델링을 한다", () => {
    const source = { plan: [], done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: MON };
    expect(getTotalMinutes(getLightBlock(SAT, source).steps)).toBe(30);
    expect(getLightBlock("2027-02-20", source).steps.map((step) => step.label)).toEqual(["모델링 코드 손에 익히기"]);
    const [sat, sun] = getWeekPlan(week, { days: toMap([day(SAT, { availability: "light" }), day(addDaysToDateKey(SAT, 1), { availability: "off" })]), studied: new Set(), filledDates: new Set(), todayKey: MON, now: Date.parse(`${MON}T12:00:00+09:00`), remaining: [], taskSource: source }).slice(5);
    expect(sat).toMatchObject({ status: "planned", isLight: true, time: "편한 시간에", tasks: [{ minutes: 30 }] });
    expect(sun).toMatchObject({ status: "off", tasks: [] });
  });
});

describe("남은 공부 시간", () => {
  it("앞으로 할 공부만 분야별로 더해 많은 순서로 낸다", () => {
    const plan = (status: "planned" | "done", area: "coding" | "aice", minutes: number) => ({ dateKey: MON, status, isLight: false, time: null, tasks: [{ area, label: "", minutes }] });
    expect(getPlannedMinutes([plan("planned", "aice", 30), plan("planned", "coding", 90), plan("done", "coding", 60), plan("planned", "aice", 30)])).toEqual([
      { area: "coding", minutes: 90 }, { area: "aice", minutes: 60 },
    ]);
  });
  it("시간과 분으로 읽는다", () => {
    expect([30, 60, 90].map(formatMinutes)).toEqual(["30분", "1시간", "1시간 30분"]);
  });
});

describe("주간 계획의 오늘", () => {
  it("잘 시간이 지나면 오늘 계획을 더 보여주지 않는다", () => {
    const taskSource = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: MON };
    const status = (now: string) =>
      getWeekPlan(getWeek(MON), { days: new Map(), studied: new Set(), filledDates: new Set(), todayKey: FRI, now: at(now), remaining: [], taskSource })[4].status;
    expect(status(`${FRI}T22:00:00`)).toBe("planned");
    expect(status(`${SAT}T04:22:00`)).toBe("missed");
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

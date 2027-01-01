import { addDaysToDateKey } from "@/shared/lib/date";
import { describe, it, expect } from "vitest";
import { getWeek } from "@/shared/lib/date";
import { createStudyDay } from "@/entities/study-day/model/study-day.type";
import type { StudyDay, StudySession, TaskKind } from "@/entities/study-day/model/study-day.type";
import type { WrongNote } from "@/entities/wrong-note/model/wrong-note.type";
import {
  DEFAULT_PLAN, ORIGINAL_SCHEDULE, arrangePlan, getCodingLead, scheduleCoding,
  scheduleJsTest, canLighten, createPastSession, fitSteps, getProgress, isPastSession, refreshJsStep, formatClock, formatMinutes, getPlannedMinutes, getAvailability, getDoneKinds, getFill, getFillBlock, getLightBlock, getMadeUpDates, getMinutesAfterHome, getPlansBlock, getMonthReview, getPlan, getRemainingKinds, getRetryNotes, getSessionEnd, getStudyHours, getTask, getTaskBlock, getTotalMinutes, getWeekMessage, getWeekPlan, getWeekStatus, getWeekToCheck, getWeekendBlock, isBedtime, isDayOff, isFillOver, toggleStep,
} from "./routine";
import { checkSteps } from "./activity";
import { CODING_END, PLANNED_PROBLEMS, getCodingState, getSolvedUrls, pickProblems } from "./codingPlan";
import type { CodingState } from "./codingPlan";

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
    ["다 한 금요일", FRI, [MON, TUE, WED, THU, FRI], [], 5, "이번 주 평일 5일을 모두 학습했어요"],
    ["하나도 못 하고 맞은 주말", SAT, [], [], 5, "월요일에 새로 시작해요"],
  ])("%s", (_, today, studied, days, goal, message) => {
    const result = status(today, studied, days);
    expect(result.goal).toBe(goal);
    expect(getWeekMessage(result)).toBe(message);
  });

  it("금요일 밤 12시 30분이 지나면 더 채울 수 없다", () => {
    expect(isFillOver(FRI, toMap([]), at(`${SAT}T00:29:00`))).toBe(false);
    expect(isFillOver(FRI, toMap([]), at(`${SAT}T00:30:00`))).toBe(true);
    expect(isFillOver(THU, toMap([]), at(`${FRI}T00:30:00`))).toBe(false);
  });
  it("쉬기로 한 날에 공부했으면 채운 날로 센다", () => {
    expect(status(FRI, [THU], [off(THU), off(TUE)])).toMatchObject({ goal: 4, filled: 1 });
  });
});

describe("가벼운 날과 금요일 채우기", () => {
  const week = getWeek(MON);
  const fill = (studied: string[], days: StudyDay[] = [], today = FRI) => getFill(week, toMap(days), new Set(studied), today, ["retry"]);

  it("금요일에는 못 한 보통 날을 먼저, 그다음 가벼운 날을 채우고, 없으면 하지 않는다", () => {
    expect(fill([MON, THU])).toEqual({ kind: "retry", makeupFor: TUE });
    expect(fill([MON, TUE, THU])).toEqual({ kind: "cs", makeupFor: WED });
    expect(fill([MON, TUE, WED, THU])).toBeNull();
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

  it("평일은 밤 12시 30분을 넘기지 않는다", () => {
    expect(end(MON, `${MON}T23:00:00`)).toBe("밤 12시");
    expect(end(MON, `${MON}T23:20:00`)).toBe("밤 12시 20분");
    expect(end(MON, `${MON}T23:50:00`)).toBe("밤 12시 30분");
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
  it("막힌 면접 질문을 먼저, 그다음 자주 나오는 질문과 약한 주제를 번갈아 주고, 연습한 것은 뒤로 미룬다", () => {
    const question = { id: "q1", question: "이벤트 루프란?", companyId: "c1", companyName: "가온" };
    const talk = { ...source, questions: [question], topics: ["정규화", "SQL"] };
    expect(getTask("explain", talk)).toMatchObject({ target: "q1", detail: "이벤트 루프란? (가온)", path: "/companies/research/c1" });
    expect(getTask("explain", { ...talk, done: ["explain"] }).target).toBe("bank-intro");
    expect(getTask("explain", { ...talk, done: ["explain", "explain"] }).target).toBe("정규화");
    const days = [day("2026-12-16", { sessions: [session({ target: "q1" })] }), day("2026-12-17", { sessions: [session({ target: "정규화" })] })];
    expect(getTask("explain", { ...talk, days }).target).toBe("bank-intro");
    const sunday = getWeekendBlock("2026-12-20", talk).steps.map((step) => ({ ...step, target: step.target ? "bank-intro" : null, isDone: true }));
    expect(getTask("explain", { ...talk, days: [...days, day("2026-12-20", { sessions: [session({ steps: sunday })] })] }).target).toBe("bank-project");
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
    expect(getTaskBlock("cs", source).steps[0].label).toBe("말로 답해 보기: 1분 자기소개를 해 주세요");
    expect(getTaskBlock("explain", { ...source, csDueCount: 0 }).steps[0].label).toBe("지난번에 푼 문제 떠올리기");
  });
  it("면접 대비는 질문마다 30분이고, 어떻게 하는지 함께 알려 준다", () => {
    const steps = getWeekendBlock("2027-04-04", source).steps.slice(1);
    expect(steps.map((step) => [step.label, step.minutes, step.guide?.length])).toEqual([["면접 대비: 1분 자기소개를 해 주세요", 30, 3], ["면접 대비: 정규화 설명하기", 30, 3]]);
  });
  it("준비한 답변이 있으면 토요일과 일요일에 두 개씩 20분 동안 연습한다", () => {
    const answers = Array.from({ length: 5 }, (_, index) => ({ id: `a${index}`, question: `질문 ${index}` }));
    const step = (block: { steps: { label: string; minutes: number; path: string | null }[] }) => block.steps.find(({ label }) => label.startsWith("면접 대비"));
    expect(step(getWeekendBlock("2026-12-27", { ...source, answers }))).toMatchObject({ label: "면접 대비: 내 답변 2개 연습하기", minutes: 40, path: "/interview" });
    expect(getWeekendBlock(SAT, { ...source, answers }).steps.map(({ minutes: time }) => time)).toEqual([90, 40, 30]);
    expect(getTaskBlock("new", { ...source, answers, needsReview: true }).steps[0]).toMatchObject({ label: "면접 답변 보고 다듬기", minutes: 10 });
    expect(getTask("explain", { ...source, answers }).path).toBe("/interview?q=a0");
  });
  it("일요일 CS는 오답이 있으면 오답부터 풀라고 알려 준다", () => {
    const guide = (csDueCount: number) => getWeekendBlock("2026-12-27", { ...source, csDueCount }).steps[0].guide;
    expect(guide(3)?.[0]).toBe("다시 풀 CS 오답 3문제 풀기");
    expect(guide(0)).toHaveLength(2);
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
    expect(labels(SAT)).toBe("코테 2문제 풀기,AICE 코드 외우기");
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

  it("보통 날에 남은 공부를 차례로 놓고, 수요일은 가볍게, 금요일도 하루 할 일만 한다", () => {
    expect(titles(MON, [], DEFAULT_PLAN).slice(0, 5)).toEqual([
      "새 코테 풀기", "새 코테 풀기", "가볍게 복습하기", "코테 오답 풀기", "새 코테 풀기",
    ]);
  });
  it("지난 날은 한 공부를 적고, 못 한 날이 있으면 금요일에 채운다", () => {
    const days = [day(MON, { sessions: [session({ label: "토마토" })] }), day(THU, { availability: "off" })];
    expect(titles(WED, [MON], ["new"], days).slice(0, 5)).toEqual(["토마토", "missed", "가볍게 복습하기", "off", "새 코테 풀기, 못 한 날 채우기"]);
  });
});

describe("금요일 시간", () => {
  it("채울 날이 없으면 밤 11시, 있으면 10시에 시작한다", () => {
    expect(formatClock(getStudyHours(FRI, "ok", false)!.startsAt)).toBe("밤 11시");
    expect(formatClock(getStudyHours(FRI, "ok")!.startsAt)).toBe("밤 10시");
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
    const plan = (status: "planned" | "done", area: "coding" | "aice", minutes: number) => ({ dateKey: MON, status, isLight: false, isHoliday: false, time: null, tasks: [{ area, label: "", minutes }] });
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

describe("한 주에 할 공부 순서", () => {
  const arrange = (counts: Partial<Record<TaskKind, number>>) => arrangePlan({ retry: 0, cs: 0, explain: 0, new: 0, ...counts }).join();
  it("오답은 새 코테를 푼 뒤에 오고, 기본 구성은 그대로 저장된다", () => {
    expect(arrange({ new: 3, retry: 1 })).toBe(DEFAULT_PLAN.join());
    expect(arrange({ new: 2, retry: 2 })).toBe("new,retry,new,retry");
    expect(arrange({ retry: 2 })).toBe("retry,retry");
    expect(arrange({ new: 2, retry: 1, cs: 1 })).toBe("new,cs,retry,new");
  });
});

describe("공휴일", () => {
  const NEW_YEAR = "2027-01-01";
  it("평일이어도 시간을 정하지 않고 토요일처럼 공부한다", () => {
    expect(getStudyHours(NEW_YEAR, "ok")).toBeNull();
    const source = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: "2026-12-28" };
    expect(getWeekendBlock(NEW_YEAR, source)).toEqual(getWeekendBlock("2027-01-02", source));
    expect(getAvailability("2027-05-05", new Map())).toBe("ok");
  });
  it("휴일인 금요일에는 못 한 날을 채우지 않는다", () => {
    const week = getWeek(NEW_YEAR);
    expect(getFill(week, new Map(), new Set(), NEW_YEAR, ["new"])).toBeNull();
    expect(getWeekStatus(week, new Map(), new Set(), NEW_YEAR).canFill).toBe(false);
  });
});

describe("직접 고른 휴일", () => {
  const week = getWeek("2027-01-11");
  const source = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: week[0], coding: getCodingState({ solvedUrls: new Set(), isKnown: true, checkedUrls: [], skippedUrls: new Set() }) };
  const getPlans = (days: Map<string, StudyDay>, base = week) => {
    const now = at(`${base[0]}T12:00:00`);
    const { byDate } = scheduleCoding({ days, finishedDates: new Set(), todayKey: base[0], now, remaining: DEFAULT_PLAN, coding: source.coding });
    return getWeekPlan(base, { days, studied: new Set(), filledDates: new Set(), todayKey: base[0], now, remaining: DEFAULT_PLAN, taskSource: source, codingByDate: byDate });
  };
  it("평일을 휴일로 고르면 시간을 정하지 않고 토요일처럼 공부한다", () => {
    const [, tuesday] = getPlans(toMap([day(week[1], { isHoliday: true })]));
    expect(tuesday).toMatchObject({ isHoliday: true, status: "planned", time: "편한 시간에" });
    expect(tuesday.tasks.map(({ area }) => area)).toEqual(getPlans(new Map())[5].tasks.map(({ area }) => area));
    expect(getAvailability(week[2], toMap([day(week[2], { isHoliday: true })]))).toBe("ok");
  });
  it("휴일이어도 약속이나 가볍게를 함께 고를 수 있다", () => {
    const holiday = { isHoliday: true };
    const [, plans, light] = getPlans(toMap([day(week[1], { ...holiday, availability: "plans", homeAt: 20 * 60 }), day(week[2], { ...holiday, availability: "light" })]));
    expect(plans.time).toBe("저녁 8시 반~12시 반");
    expect(plans.tasks[0].label).toBe("시간 재고 풀기");
    expect(light).toMatchObject({ isLight: true, isHoliday: true, time: "편한 시간에" });
  });
  it("휴일로 고른 금요일에는 채우지 않는다", () => {
    const days = toMap([day(week[4], { isHoliday: true })]);
    expect(getFill(week, days, new Set(), week[4], ["new"])).toBeNull();
  });
  it("AICE만 하는 기간에는 휴일에도 AICE를 한다", () => {
    const march = getWeek("2027-03-08");
    expect(getPlans(toMap([day(march[1], { isHoliday: true })]), march)[1].tasks.every(({ area }) => area === "aice")).toBe(true);
  });
});

describe("약속이 있는 날", () => {
  const week = getWeek("2026-12-28");
  const home = (hour: number, minute = 0) => hour * 60 + minute;
  const plans = (dateKey: string, homeAt: number) => toMap([day(dateKey, { availability: "plans", homeAt })]);
  const coding = getCodingState({ solvedUrls: new Set(), isKnown: true, checkedUrls: [], skippedUrls: new Set() });
  const source = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: week[0], coding };
  const labels = (dateKey: string, minutes: number) => getPlansBlock(dateKey, minutes, "new", source).steps.map(({ label }) => label);

  it("집에 와서 30분 쉬고 밤 12시 30분까지 할 수 있다", () => {
    expect([home(20), home(23), home(23, 30), home(24)].map(getMinutesAfterHome)).toEqual([240, 60, 30, 0]);
    const start = (dateKey: string, homeAt: number) => formatClock(getStudyHours(dateKey, "plans", false, homeAt)!.startsAt);
    expect([start(week[0], home(19)), start(week[0], home(23)), start(week[5], home(20))]).toEqual(["밤 11시", "밤 11시 30분", "저녁 8시 30분"]);
  });
  it("너무 늦으면 쉬는 날이고, 약속을 지우면 원래대로 돌아온다", () => {
    expect(getAvailability(week[0], plans(week[0], home(23, 30)))).toBe("plans");
    expect(getAvailability(week[0], plans(week[0], home(24)))).toBe("off");
  });
  it("남은 시간에 끝낼 수 있는 것만 준다", () => {
    expect(getPlansBlock(week[0], 60, "new", source)).toEqual(getTaskBlock("new", source));
    expect(labels(week[0], 30)).toEqual(["방향에 맞춰 이동", "같은 단원에서 이어서 풀기"]);
    expect(getTotalMinutes(getPlansBlock(week[0], 30, "cs", source).steps)).toBe(30);
    expect(labels(week[0], 10)).toHaveLength(1);
    [30, 60, 100, 240].forEach((minutes) => week.slice(5).forEach((dateKey) => expect(getTotalMinutes(getPlansBlock(dateKey, minutes, "new", source).steps)).toBeLessThanOrEqual(minutes)));
  });
  it("그날 못 푼 문제는 다음 날로 밀린다", () => {
    const next = (homeAt: number) =>
      scheduleCoding({ days: plans(week[0], homeAt), finishedDates: new Set(), todayKey: week[0], now: at(`${week[0]}T12:00:00`), remaining: DEFAULT_PLAN, coding }).byDate.get(week[1])?.[0].title;
    expect([next(home(20)), next(home(23, 30)), next(home(23, 50))]).toEqual(["격자 위의 편안한 상태", "되돌아오기 2", "방향에 맞춰 이동"]);
  });
});

describe("코드트리 계획", () => {
  const monday = "2026-12-28";
  const week = Array.from({ length: 7 }, (_, index) => addDaysToDateKey(monday, index));
  const url = (title: string) => [...getSolvedUrls([title])][0];
  const state = (solved: string[] = [], checked: string[] = [], isKnown = true) =>
    getCodingState({ solvedUrls: getSolvedUrls(solved), isKnown, checkedUrls: checked.map(url), skippedUrls: new Set() });
  const source = { plan: DEFAULT_PLAN, done: [] as TaskKind[], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday, coding: state() };
  const labels = (block: { steps: { label: string }[] }) => block.steps.map(({ label }) => label);
  const main = (kind: TaskKind, coding: CodingState) => labels(getTaskBlock(kind, { ...source, coding })).slice(1, -1);
  const schedule = (coding: CodingState, todayKey = monday, remaining = DEFAULT_PLAN, days: StudyDay[] = []) =>
    scheduleCoding({ days: toMap(days), finishedDates: new Set(), todayKey, now: at(`${todayKey}T12:00:00`), remaining, coding });

  it("다음 문제부터 40분만큼 꺼내고, 이미 푼 만큼 앞으로 간다", () => {
    expect(main("new", state())).toEqual(["방향에 맞춰 이동", "되돌아오기 2"]);
    expect(main("new", state(["방향에 맞춰 이동", "되돌아오기 2"]))).toEqual(["격자 위의 편안한 상태", "블럭쌓는 명령2"]);
  });
  it("정답을 보고 체크만 한 문제는 오답이 되고, 제출하면 빠진다", () => {
    const step = getTaskBlock("retry", { ...source, coding: state(["방향에 맞춰 이동"], ["방향에 맞춰 이동", "되돌아오기 2"]) }).steps[1];
    expect(step).toMatchObject({ label: "코테 오답 풀기", minutes: 40, links: [{ label: "되돌아오기 2 (19분)" }] });
    expect(state(["방향에 맞춰 이동", "되돌아오기 2"], ["되돌아오기 2"]).wrong).toEqual([]);
    expect(state([], ["되돌아오기 2"], false).wrong).toEqual([]);
  });
  it("오답이 없으면 오답 푸는 날에도 다음 문제를 푼다", () => expect(main("retry", state())).toEqual(main("new", state())));
  it("오답이 있으면 일요일에 30분 다시 푼다. AICE만 하는 주말에는 뺀다", () => {
    const sunday = (dateKey: string, checked: string[]) => labels(getWeekendBlock(dateKey, { ...source, coding: state([], checked) }));
    expect(sunday(week[6], ["되돌아오기"])).toContain("코테 오답 풀기");
    expect(sunday(week[6], [])).not.toContain("코테 오답 풀기");
    expect(sunday("2027-02-21", ["되돌아오기"])).not.toContain("코테 오답 풀기");
  });
  it("주간 계획에 날마다 풀 문제와 오답이 나온다", () => {
    const tasks = (coding: CodingState) =>
      getWeekPlan(week, { days: new Map(), studied: new Set(), filledDates: new Set(), todayKey: monday, now: at(`${monday}T12:00:00`), remaining: DEFAULT_PLAN, taskSource: { ...source, coding }, codingByDate: schedule(coding).byDate })
        .flatMap((plan) => plan.tasks.filter(({ area }) => area === "coding").map(({ label, detail, problems }) => [label, detail, problems?.[0].title]));
    expect(tasks(state())).toEqual([
      ["dx dy, 구간 칠하기 풀기", undefined, "방향에 맞춰 이동"],
      ["dx dy, 구간 칠하기 풀기", undefined, "격자 위의 편안한 상태"],
      ["코테 오답 풀기", "오답이 없으면", "최대로 겹치는 구간"],
      // 1월 1일은 휴일이라 토요일처럼 푼다
      ["시간 재고 풀기", undefined, "빙빙 돌며 수로 직사각형 채우기"],
      ["시간 재고 풀기", undefined, "되돌아오기"],
    ]);
    const withWrong = tasks(state([], ["방향에 맞춰 이동"]));
    expect(withWrong[2]).toEqual(["코테 오답 풀기", "아직 혼자 못 푼 문제", "방향에 맞춰 이동"]);
    expect(withWrong[5]).toEqual(["코테 오답 풀기", "아직 혼자 못 푼 문제", "방향에 맞춰 이동"]);
  });
  it("많이 풀면 당겨지고 쉬면 밀린다", () => {
    const first = pickProblems(state().line, 200).map(({ title }) => title);
    const base = schedule(state()).finishOn!;
    expect(schedule(state(first)).finishOn! < base).toBe(true);
    const off = Array.from({ length: 14 }, (_, index) => day(addDaysToDateKey(monday, index), { availability: "off" }));
    expect(schedule(state(), monday, DEFAULT_PLAN, off).finishOn! > base).toBe(true);
    expect(schedule({ line: [], wrong: [] }).finishOn).toBeNull();
  });
  it("처음 계획은 지원을 시작할 무렵 끝나고, 그보다 몇 문제 앞섰는지 센다", () => {
    // JS 문법을 외우느라 나흘 늦게 시작해, 일주일 안으로 넘기는 것은 괜찮다
    expect(ORIGINAL_SCHEDULE.finishOn! <= addDaysToDateKey(CODING_END, 7)).toBe(true);
    expect([...ORIGINAL_SCHEDULE.byDate.values()].flat()).toHaveLength(PLANNED_PROBLEMS.length);
    const first = getWeek("2027-01-04");
    expect(getCodingLead(state(), new Set(), first[0])).toBe(0);
    expect(getCodingLead(state(), new Set(), first[1])).toBe(-2);
    expect(getCodingLead(state(["방향에 맞춰 이동"], ["되돌아오기 2", "되돌아오기"]), new Set(), first[1])).toBe(1);
  });
  it("오래 걸리는 문제는 평일에 건너뛰어 토요일이나 휴일에 푼다", () => {
    // AICE만 하는 주말이 시작되면 남은 문제는 평일에 푼다
    [...ORIGINAL_SCHEDULE.byDate].filter(([dateKey]) => dateKey <= CODING_END).forEach(([dateKey, problems]) => problems.forEach(({ minutes }) => minutes > 45 && expect(isDayOff(dateKey)).toBe(true)));
  });
  it("예전 기본 구성으로 저장한 주는 새 기본 구성으로 본다", () => {
    const old: TaskKind[] = ["retry", "new", "retry", "new"];
    const saved = (dateKey: string) => [{ ...createStudyDay(dateKey), plan: old }];
    expect(getPlan("2027-01-04", saved(monday))).toEqual(DEFAULT_PLAN);
    expect(getPlan("2027-01-04", saved("2027-01-04"))).toEqual(old);
  });
  it("제출한 문제는 체크된 것으로 본다", () => {
    const { steps } = getTaskBlock("new", source);
    expect(checkSteps(steps, { solvedUrls: getSolvedUrls(["되돌아오기 2"]), passedNoteDays: new Set<number>(), didJsRetest: false, didJsWarmup: false, practiced: 0, didReview: false, aiceCount: 0, didCs: false }).map(({ isDone }) => Boolean(isDone))).toEqual([false, false, true, false]);
  });
});

describe("JS 문법 점검", () => {
  const week = getWeek("2027-01-11");
  const now = at(`${week[0]}T12:00:00`);
  const coding = getCodingState({ solvedUrls: new Set(), isKnown: true, checkedUrls: [], skippedUrls: new Set() });
  const place = (days: Map<string, StudyDay> = new Map(), finishedDates = new Set<string>(), todayKey = week[0]) =>
    scheduleJsTest({ days, finishedDates, todayKey, now: at(`${todayKey}T12:00:00`), steps: [{ stage: "test" }, { stage: "note" }, { stage: "retest" }] });

  it("남은 점검을 하루 하나씩 놓고, 쉬는 날은 건너뛴다", () => {
    expect([...place()]).toEqual([[week[0], { stage: "test" }], [week[1], { stage: "note" }], [week[2], { stage: "retest" }]]);
    expect([...place(toMap([day(week[1], { isHoliday: true }), day(week[2], { availability: "off" })]), new Set([week[0]])).keys()]).toEqual([week[1], week[3], week[4]]);
    // 토요일에는 하고, CS와 면접을 하는 일요일은 비운다
    expect([...place(new Map(), new Set(), week[4]).keys()]).toEqual([week[4], week[5], getWeek("2027-01-18")[0]]);
  });
  it("토요일과 휴일에는 코테 자리에 넣고 면접 연습은 그대로 한다", () => {
    const source = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], answers: [{ id: "a", question: "질문" }], topics: [], days: [], monday: week[0], coding };
    const { title, steps } = getWeekendBlock(week[5], { ...source, jsStep: { stage: "note", detail: "문자열 8개" } });
    expect(title).toBe("JS 문법과 면접 연습하기");
    expect(steps[0]).toMatchObject({ label: "JS 문법 외우기: 문자열 8개", minutes: 60, path: "/js-test" });
    expect(steps.some(({ label }) => label.startsWith("코테"))).toBe(false);
    const plans = getWeekPlan(week, { days: new Map(), studied: new Set(), filledDates: new Set(), todayKey: week[0], now, remaining: DEFAULT_PLAN, taskSource: source, jsDays: new Map([[week[5], { stage: "note" as const, detail: "문자열 8개" }]]) });
    expect(plans[5].tasks[0]).toMatchObject({ area: "coding", label: "JS 문법 외우기", detail: "문자열 8개" });
    expect(plans[5].tasks.some(({ area }) => area === "interview")).toBe(true);
  });
  it("점검하는 날에는 코테를 쉬고, 이어지는 날에 첫 문제부터 푼다", () => {
    const jsDays = place();
    const { byDate } = scheduleCoding({ days: new Map(), finishedDates: new Set(), todayKey: week[0], now, remaining: DEFAULT_PLAN, coding, jsDays });
    expect([...byDate.keys()][0]).toBe(week[3]);
    const source = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: week[0], coding };
    const plans = getWeekPlan(week, { days: new Map(), studied: new Set(), filledDates: new Set(), todayKey: week[0], now, remaining: DEFAULT_PLAN, taskSource: source, codingByDate: byDate, jsDays });
    expect(plans.slice(0, 4).map(({ tasks }) => [tasks[0].label, tasks[0].minutes])).toEqual([["JS 문법 진단하기", 60], ["틀린 JS 문법 외우기", 60], ["JS 문법 재시험 보기", 30], ["dx dy, 구간 칠하기 풀기", 60]]);
  });
  it("점검을 마치면 코테 전에 몸풀기를 한다", () => {
    const source = { plan: DEFAULT_PLAN, done: [], retryNotes: [], csDueCount: 0, questions: [], topics: [], days: [], monday: week[0], coding, jsStage: "done" as const };
    const first = getTaskBlock("new", source).steps;
    expect(first[0]).toMatchObject({ label: "JS 문법 5문제로 몸풀기", minutes: 10 });
    const both = getTaskBlock("new", { ...source, needsReview: true, answers: [{ id: "a", question: "질문" }] }).steps;
    expect(both.slice(0, 2).map(({ label, minutes }) => [label, minutes])).toEqual([["JS 문법 5문제로 몸풀기", 5], ["면접 답변 보고 다듬기", 10]]);
    expect(getTotalMinutes(both)).toBe(getTotalMinutes(first));
    expect(getTaskBlock("new", { ...source, needsJsFocus: true }).steps[0]).toMatchObject({ label: "JS 문법 집중 훈련", minutes: 10 });
  });
});

describe("했는데 적지 못한 공부", () => {
  it("지난 날에 적으면 마친 공부가 되고, 나중에 적은 것인지 안다", () => {
    const session = createPastSession("2026-12-28", { kind: "light", label: "JS 문법 진단하기" });
    expect(session).toMatchObject({ startedAt: at("2026-12-28T23:00:00"), endedAt: at("2026-12-29T00:00:00"), steps: [] });
    expect(isPastSession(session)).toBe(true);
    expect(isPastSession({ id: "1798000000000-0" })).toBe(false);
  });
  it("공부하는 사이 JS 문법 차례가 바뀌면 하던 공부도 바뀐다", () => {
    const session = { ...createPastSession("2026-12-29", { kind: "light", label: "JS 문법 진단하기" }), id: "1", endedAt: null, steps: [{ label: "56문제 풀기", minutes: 60, path: "/js-test" }] };
    const next = refreshJsStep(session, { stage: "note", detail: "입력 6개" });
    expect(next.label).toBe("틀린 JS 문법 외우기");
    expect(next.steps[0]).toMatchObject({ label: "약점 노트 보고 다시 쓰기", minutes: 60 });
    expect(refreshJsStep(next, { stage: "note", detail: "입력 5개" })).toBe(next);
    expect(refreshJsStep(session, undefined)).toBe(session);
    const weekend = { ...session, label: "JS 문법과 면접 연습하기", steps: [{ label: "JS 문법 외우기: 문자열 8개", minutes: 60, path: "/js-test" }] };
    expect(refreshJsStep(weekend, { stage: "retest", detail: "47문제" })).toMatchObject({ label: "JS 문법과 면접 연습하기", steps: [{ label: "JS 문법 재시험: 47문제" }] });
  });
  it("계획한 문제는 처음 풀거나 정답을 본 날만 센다", () => {
    const solves = [{ title: "되돌아오기 2", solvedAt: at("2027-01-05T23:30:00") }, { title: "되돌아오기 2", solvedAt: at("2027-01-07T23:30:00") }, { title: "계획에 없는 문제", solvedAt: at("2027-01-05T23:30:00") }];
    const checked = day("2027-01-04", { sessions: [{ ...createPastSession("2027-01-04", { kind: "new", label: "" }), steps: [{ label: "a", minutes: 10, path: PLANNED_PROBLEMS[0].url, isDone: true }] }] });
    expect(getProgress(solves, [checked]).map(({ dateKey }) => dateKey)).toEqual(["2027-01-04", "2027-01-05"]);
  });
});

import { useEffect, useState } from "react";
import type { DayAvailability, StudyDay, StudySession, StudyStep } from "@/entities/study-day/model/study-day.type";
import type { JsStudyStep } from "@/entities/js-test/model/jsTest";
import { checkSteps } from "./activity";
import type { DayActivity } from "./activity";
import { countRequired, getCarryKey, getStepKey, isCarried, markOrigins, pickCarried, sortSteps } from "./carry";
import { fitSteps, getDeadline, getSessionEnd, getStudyHours, getTotalMinutes, isBedtime, isFreeDay, isSessionDone, refreshJsStep, toggleStep } from "./routine";
import type { StudyBlock } from "./routine";

const MINUTE_MS = 60 * 1000;

export interface TodayPlanSource {
  todayKey: string;
  now: number;
  day: StudyDay | undefined;
  availability: DayAvailability;
  /** 약속이 있는 날 집에 오는 시각. 약속이 없으면 null */
  homeAt: number | null;
  /** 주말이나 가벼운 날처럼 정해진 공부. 보통 날은 null */
  fixedBlock: StudyBlock | null;
  /** 보통 날에 고를 수 있는 공부 */
  taskBlocks: StudyBlock[];
  /** 금요일에 하루 할 일을 마치고 이어서 할 공부 */
  fill: (StudyBlock & { makeupFor: string | null }) | null;
  /** 시작을 누르지 않았어도 오늘 공부한 흔적이 있는지 */
  isStudied: boolean;
  /** 앱에 남은 기록으로 아는 오늘 한 공부 */
  activity: DayActivity;
  /** 오늘 할 JS 문법 점검 */
  jsStep?: JsStudyStep;
  /** 어제까지 못 한 학습. 오래된 순서 */
  carried: StudyStep[];
  onChange: (patch: Partial<Pick<StudyDay, "sessions" | "droppedSteps" | "isRested" | "availability" | "homeAt" | "isLightened" | "doingStep">>) => void;
}

/** 오늘 할 것 하나와, 그것에 할 수 있는 일 */
export interface TodayEntry {
  step: StudyStep;
  onToggle: () => void;
  /** 기록을 보고 저절로 체크한 것인지. 눌러도 풀리지 않는다 */
  isAuto: boolean;
  /** 밀린 학습만 뺄 수 있다 */
  onDrop?: () => void;
}

export type TodayPlanState = ReturnType<typeof useTodayPlan>;

/** 오늘 할 것과 한 것. Today와 Weekly가 같은 것을 보여준다 */
export function useTodayPlan({ todayKey, now, day, availability, homeAt, fixedBlock, taskBlocks, fill, isStudied, activity, jsStep, carried, onChange }: TodayPlanSource) {
  const [pickedKind, setPickedKind] = useState<StudyBlock["kind"] | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [wantsMore, setWantsMore] = useState(false);
  const [skipsFill, setSkipsFill] = useState(false);
  const [showsAllCarried, setShowsAllCarried] = useState(false);

  const fresh = (day?.sessions ?? []).map((session) => (isSessionDone(session, now) ? session : refreshJsStep(session, jsStep)));
  // 연습한 수를 공부마다 겹쳐 세지 않게 한꺼번에 체크한다
  const checkedSteps = checkSteps(fresh.flatMap(({ steps }) => steps), activity);
  const sessions = fresh.map((session, index) => {
    const start = fresh.slice(0, index).reduce((sum, { steps }) => sum + steps.length, 0);
    return { ...session, steps: checkedSteps.slice(start, start + session.steps.length) };
  });
  const running = sessions.find((session) => !isSessionDone(session, now));
  // 다른 화면에서 남은 순서까지 다 하고 돌아오면 마치기를 누르지 않아도 끝난 것으로 적는다
  const finishedId = running && running.steps.length > 0 && running.steps.every((step) => step.isDone) ? running.id : null;
  useEffect(() => {
    if (!finishedId) return;
    setWantsMore(false);
    onChange({ sessions: sessions.map((session) => (session.id === finishedId ? { ...session, endedAt: now } : session)) });
    // 끝난 공부가 바뀔 때 한 번만 적는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishedId]);

  const replaceSession = (id: string, next: StudySession[]) => onChange({ sessions: sessions.flatMap((item) => (item.id === id ? next : [item])) });

  const toggle = (session: StudySession, index: number) => {
    setWantsMore(false);
    const next = toggleStep(session, index, now);
    // 잘못 누른 것을 모두 풀면 공부한 날로 남지 않게 지운다
    replaceSession(session.id, next.steps.some(({ isDone }) => isDone) ? [next] : []);
  };

  const drop = (step: StudyStep) => ({ droppedSteps: [...(day?.droppedSteps ?? []), getCarryKey(step)] });
  const dropFrom = (session: StudySession, index: number) => {
    const steps = session.steps.filter((_, order) => order !== index);
    const next = steps.length === 0 ? [] : [{ ...session, steps, endedAt: session.endedAt ?? (steps.every(({ isDone }) => isDone) ? now : null) }];
    onChange({ ...drop(session.steps[index]), sessions: sessions.flatMap((item) => (item.id === session.id ? next : [item])) });
  };

  const isFree = isFreeDay(todayKey, day);
  const hours = getStudyHours(todayKey, availability, Boolean(fill), homeAt, isFree);
  const nextFill = hours && now < hours.endsAt ? fill : null;
  const isFilling = isStudied && !wantsMore && nextFill !== null && !skipsFill;

  const options = fixedBlock && (!isStudied || (sessions.length === 0 && !wantsMore)) ? [fixedBlock] : taskBlocks;
  const block = isFilling ? nextFill : (options.find((option) => option.kind === pickedKind) ?? options[0]);
  const ownEnd = getSessionEnd(todayKey, availability, getTotalMinutes(block.steps), now, isFree);
  const ownSteps = markOrigins(fitSteps(block.steps, Math.round((ownEnd - now) / MINUTE_MS)), todayKey, jsStep);
  // 밀린 학습은 오늘의 학습을 하고 남는 시간만큼 보여준다. 가볍게 하는 날에는 펼쳤을 때만 보인다
  const offered = sessions.length === 0 && !isFilling && !wantsMore ? carried : [];
  const spare = availability === "ok" ? (getDeadline(todayKey) - now) / MINUTE_MS - getTotalMinutes(ownSteps) : 0;
  const shownCarried = showsAllCarried ? offered : pickCarried(offered, spare);
  const hiddenCount = offered.length - shownCarried.length;
  const steps = checkSteps(sortSteps([...shownCarried, ...ownSteps], todayKey), activity);
  const endsAt = getSessionEnd(todayKey, availability, getTotalMinutes(steps), now, isFree);

  // 시작을 누르지 않고 일부만 한 쉬는 날에는, 남은 것을 계속 보여준다
  const isLoose = isStudied && sessions.length === 0 && fixedBlock?.kind === "weekend" && !wantsMore;
  const required = countRequired(isLoose ? steps : sessions.flatMap((session) => session.steps), todayKey);
  const leftCount = required.total - required.done;
  const isPartlyDone = isLoose && leftCount > 0 && !isBedtime(todayKey, now);

  /** 하나를 체크하면 오늘 할 것을 모두 적어 둔다 */
  const check = (index: number) => {
    const session: StudySession = {
      id: `${now}-${sessions.length}`,
      kind: block.kind,
      label: block.detail && block.target ? `${block.title}: ${block.detail}` : block.title,
      target: block.target,
      startedAt: now,
      endsAt,
      endedAt: null,
      steps,
      isFill: isFilling,
      makeupFor: isFilling ? nextFill.makeupFor : null,
    };
    setIsPicking(false);
    setWantsMore(false);
    onChange({ sessions: [...sessions, toggleStep(session, index, now)] });
  };

  // 공부하는 중이거나 다 한 날에는 적어 둔 것만, 아니면 할 것까지 보여준다
  const isResting = availability === "off" && !isStudied && !wantsMore;
  const showsOffer = !running && !isResting && (!isStudied || isFilling || isPartlyDone || wantsMore || (isLoose && leftCount > 0));
  const isAuto = (step: StudyStep) => Boolean(checkSteps([{ ...step, isDone: false }], activity)[0].isDone);
  const entries: TodayEntry[] = [
    ...sessions.flatMap((session) => session.steps.map((step, index) => ({ step, isAuto: isAuto(step), onToggle: () => toggle(session, index), onDrop: step.from && step.from < todayKey && isCarried(step) ? () => dropFrom(session, index) : undefined }))),
    ...(showsOffer ? steps.map((step, index) => ({ step, isAuto: isAuto(step), onToggle: () => check(index), onDrop: step.from && step.from < todayKey && isCarried(step) ? () => onChange(drop(step)) : undefined })) : []),
  ];
  const isDoing = (step: StudyStep) => !step.isDone && day?.doingStep === getStepKey(step, todayKey);
  const setDoing = (step: StudyStep | null) => onChange({ doingStep: step && getStepKey(step, todayKey) });

  return {
    sessions, running, block, steps, options, hours, endsAt, nextFill, isFree, isFilling, isLoose, isPartlyDone, isResting, required, leftCount, hiddenCount, entries,
    wantsMore, setWantsMore, isPicking, setIsPicking, setPickedKind, setSkipsFill, setShowsAllCarried, toggle, check, drop, dropFrom, isDoing, setDoing,
  };
}

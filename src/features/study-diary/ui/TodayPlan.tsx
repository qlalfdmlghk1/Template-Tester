import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import type { DayAvailability, StudyDay, StudySession } from "@/entities/study-day/model/study-day.type";
import { DEFAULT_HOME_AT, fitSteps, formatClock, getSessionEnd, getStudyHours, getTotalMinutes, isBedtime, isFreeDay, isSessionDone, isWrapUpTime, refreshJsStep, toggleStep } from "../model/routine";
import type { JsStudyStep } from "@/entities/js-test/model/jsTest";
import { checkSteps } from "../model/activity";
import type { DayActivity } from "../model/activity";
import type { StudyBlock } from "../model/routine";
import type { CommuteQuestion } from "../model/commute";
import type { DayPlanTask } from "../model/routine";
import { CommuteRow, DoneRow } from "./CommuteCard";
import { Hero } from "./Hero";
import { HomeTimePicker } from "./HomeTimePicker";
import { StepList } from "./StepList";

const MINUTE_MS = 60 * 1000;

interface TodayPlanProps {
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
  canLighten: boolean;
  /** 시작을 누르지 않았어도 오늘 공부한 흔적이 있는지 */
  isStudied: boolean;
  weekMessage: string;
  /** 앱에 남은 기록으로 아는 오늘 한 공부 */
  activity: DayActivity;
  /** 이동할 때 볼 면접 질문. 이동하지 않는 날에는 없다 */
  commute?: CommuteQuestion[];
  /** 시작을 누르지 않고 오늘 한 공부 */
  doneTasks: DayPlanTask[];
  /** 오늘 할 JS 문법 점검 */
  jsStep?: JsStudyStep;
  onChange: (patch: Partial<Pick<StudyDay, "sessions" | "isRested" | "availability" | "homeAt" | "isLightened">>) => void;
}

const mainButton = "w-full sm:w-auto min-h-[52px] px-7 text-base font-bold rounded-md bg-white text-primary";
const subButton = "flex-1 sm:flex-none min-h-[52px] px-4 text-base font-semibold rounded-md bg-hero-soft text-hero-ink";

/** 오늘 할 일과 끝낼 시간. 시작하면 남은 시간과 지금 할 차례를 보여준다 */
export function TodayPlan({ todayKey, now, day, availability, homeAt, fixedBlock, taskBlocks, fill, canLighten, isStudied, weekMessage, activity, commute, doneTasks, jsStep, onChange }: TodayPlanProps) {
  const [pickedKind, setPickedKind] = useState<StudyBlock["kind"] | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [wantsMore, setWantsMore] = useState(false);
  const [skipsFill, setSkipsFill] = useState(false);

  const sessions = (day?.sessions ?? []).map((session) => {
    const fresh = isSessionDone(session, now) ? session : refreshJsStep(session, jsStep);
    return { ...fresh, steps: checkSteps(fresh.steps, activity) };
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
    replaceSession(session.id, [toggleStep(session, index, now)]);
  };

  const commuteRow = commute && <CommuteRow items={commute} />;

  if (running) {
    const doneCount = running.steps.filter((step) => step.isDone).length;
    return (
      <Hero
        mood="focus"
        eyebrow={isWrapUpTime(todayKey, now) ? `이제 마무리해요, ${formatClock(running.endsAt)}에 끝나요` : `${formatClock(running.endsAt)}에 끝나요`}
        title={`${Math.ceil((running.endsAt - now) / MINUTE_MS)}분 남았어요`}
        detail={running.steps.length > 0 ? `${running.label}, ${running.steps.length}개 중 ${doneCount}개 했어요` : running.label}
        steps={
          <>
            {running.steps.length > 0 && <StepList steps={running.steps} isRunning onToggle={(index) => toggle(running, index)} />}
            {commuteRow}
          </>
        }
      >
        <button
          type="button"
          className={mainButton}
          onClick={() => {
            setWantsMore(false);
            replaceSession(running.id, [{ ...running, endedAt: now }]);
          }}
        >
          마치기
        </button>
        <button type="button" className={subButton} onClick={() => replaceSession(running.id, [])}>
          시작 취소
        </button>
      </Hero>
    );
  }

  const isFree = isFreeDay(todayKey, day);
  const hours = getStudyHours(todayKey, availability, Boolean(fill), homeAt, isFree);
  // 정한 시간이 지났으면 금요일이라도 더 권하지 않는다
  const homePicker = homeAt !== null && !isStudied && (
    <div className="flex flex-wrap items-center gap-2 basis-full mt-1 p-3 rounded-md bg-surface">
      <HomeTimePicker value={homeAt} isDayOff={isFree} onChange={(next) => onChange({ availability: "plans", homeAt: next })} />
      <button type="button" className="min-h-[44px] text-sm font-semibold text-primary" onClick={() => onChange({ availability: null, homeAt: null })}>
        약속이 없어졌어요
      </button>
    </div>
  );
  const nextFill = hours && now < hours.endsAt ? fill : null;
  const isFilling = isStudied && !wantsMore && nextFill !== null && !skipsFill;

  if (isStudied && !wantsMore && !isFilling) {
    const stepped = sessions.filter((session) => session.steps.length > 0);
    const steps = (
      <>
        {stepped.map((session) => (
          // 순서가 하나뿐이면 무엇을 한 것인지 알 수 있게 공부 이름으로 보여준다
          <StepList key={session.id} steps={session.steps.length === 1 ? [{ ...session.steps[0], label: session.label }] : session.steps} onToggle={(index) => toggle(session, index)} />
        ))}
        {(doneTasks.length > 0 || commute) && (
          <div className="mt-4">
            {doneTasks.map(({ label, detail }, index) => (
              <DoneRow key={index} label={label} detail={detail} />
            ))}
            {commuteRow}
          </div>
        )}
      </>
    );
    // 못 본 질문은 내일로 넘어가니, 잘 시간이 지나면 남았다고 하지 않는다
    const left = isBedtime(todayKey, now) ? [] : (commute ?? []).filter((item) => !item.isDone);
    if (left.length > 0) {
      return (
        <Hero mood="ready" eyebrow="공부는 끝났어요" title={`면접 질문 ${left.length}개만 더 보면 오늘 끝!`} detail="집에 갈 때 보면 돼요. 못 보면 다음 날로 넘어가요." steps={steps}>
          <Link to={`/interview?read=${encodeURIComponent(left[0].id)}`} className={cn(mainButton, "inline-flex items-center justify-center")}>
            면접 질문 보기
          </Link>
          <button type="button" className={subButton} onClick={() => setWantsMore(true)}>
            할 일 추가하기
          </button>
        </Hero>
      );
    }
    return (
      <Hero mood="done" eyebrow="오늘 할 일 끝" title="오늘 할 일을 다 했어요!" detail={weekMessage} steps={steps}>
        <button type="button" className={mainButton} onClick={() => setWantsMore(true)}>
          할 일 추가하기
        </button>
      </Hero>
    );
  }

  if (availability === "off" && !isStudied && !wantsMore) {
    return (
      <Hero mood="rest" eyebrow="오늘은 쉬는 날" title="푹 쉬고 내일 만나요" detail={weekMessage} steps={commuteRow}>
        <button type="button" className={mainButton} onClick={() => setWantsMore(true)}>
          그래도 공부하기
        </button>
        {homePicker}
      </Hero>
    );
  }

  if (isBedtime(todayKey, now) && !isStudied && !wantsMore) {
    return (
      <Hero mood="rest" eyebrow="잘 시간이 지났어요" title="오늘은 이만 자요" detail="푹 자고 내일 다시 해요">
        <button type="button" className={mainButton} onClick={() => setWantsMore(true)}>
          30분만 하고 자기
        </button>
      </Hero>
    );
  }

  const options = fixedBlock && !isStudied ? [fixedBlock] : taskBlocks;
  const block = isFilling ? nextFill : (options.find((option) => option.kind === pickedKind) ?? options[0]);
  const endsAt = getSessionEnd(todayKey, availability, getTotalMinutes(block.steps), now, isFree);
  const steps = checkSteps(fitSteps(block.steps, Math.round((endsAt - now) / MINUTE_MS)), activity);
  // 순서 목록에 이미 나온 내용은 제목 아래에 다시 적지 않는다
  const detail = steps.some((step) => block.detail && step.label.includes(block.detail)) ? null : block.detail;
  const canPick = !isFilling && options.length > 1;

  /** 시작 버튼을 누르지 않고 바로 체크해도 그때부터 시작한 것으로 본다 */
  const start = (checked?: number) => {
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
    if (checked !== undefined) setWantsMore(false);
    onChange({ sessions: [...sessions, checked === undefined ? session : toggleStep(session, checked, now)] });
  };

  return (
    <Hero
      mood="ready"
      eyebrow={
        hours && now < hours.startsAt && !isStudied
          ? `${formatClock(hours.startsAt)} 시작, 늦어도 ${formatClock(hours.endsAt)}까지`
          : `지금 시작하면 ${formatClock(endsAt)}에 끝나요`
      }
      title={block.title}
      detail={detail}
      steps={
        <>
          <StepList steps={steps} onToggle={start} next={!isStudied && nextFill ? { label: nextFill.title, minutes: getTotalMinutes(nextFill.steps) } : undefined} />
          {commuteRow}
        </>
      }
    >
      <button type="button" className={mainButton} onClick={() => start()}>
        시작
      </button>
      {isFilling && (
        <button type="button" className={subButton} onClick={() => setSkipsFill(true)}>
          오늘은 여기까지
        </button>
      )}
      {!isStudied && canLighten && !isBedtime(todayKey, now) && (
        <button type="button" className={subButton} onClick={() => onChange({ availability: "light", isLightened: true })}>
          오늘은 가볍게
        </button>
      )}
      {!isStudied && homeAt === null && !isBedtime(todayKey, now) && (
        <button type="button" className={subButton} onClick={() => onChange({ availability: "plans", homeAt: DEFAULT_HOME_AT, isLightened: false })}>
          약속 있어요
        </button>
      )}
      {isFree && !isStudied && !isBedtime(todayKey, now) && availability !== "off" && (
        <button type="button" className={subButton} onClick={() => onChange({ availability: "off", isLightened: false })}>
          오늘은 쉬기
        </button>
      )}
      {!isStudied && day?.isLightened && (
        <button type="button" className={subButton} onClick={() => onChange({ availability: "ok", isLightened: false })}>
          원래대로 하기
        </button>
      )}
      {isStudied && wantsMore && (
        <button type="button" className={subButton} onClick={() => setWantsMore(false)}>
          돌아가기
        </button>
      )}
      {canPick && (
        <button type="button" aria-expanded={isPicking} className={subButton} onClick={() => setIsPicking((prev) => !prev)}>
          다른 것 하기
        </button>
      )}
      {homePicker}
      {isPicking && canPick && (
        <ul className="basis-full mt-1 px-4 py-1 rounded-md bg-hero-soft list-none">
          {options.map((option) => (
            <li key={option.kind}>
              <button
                type="button"
                aria-pressed={option === block}
                className={cn("w-full min-h-[48px] py-2 text-left text-base", option === block && "font-bold")}
                onClick={() => {
                  setPickedKind(option.kind);
                  setIsPicking(false);
                }}
              >
                {option.title}
                {option.detail && <span className="block text-sm font-normal">{option.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Hero>
  );
}

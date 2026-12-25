import { useState } from "react";
import type { ReactNode } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { DayAvailability, StudyDay, StudySession } from "@/entities/study-day/model/study-day.type";
import { fitSteps, formatClock, getSessionEnd, getStudyHours, getTotalMinutes, isBedtime, isSessionDone, toggleStep } from "../model/routine";
import type { StudyBlock } from "../model/routine";
import { Mascot } from "./Mascot";
import type { MascotMood } from "./Mascot";
import { StepList } from "./StepList";

const MINUTE_MS = 60 * 1000;

interface TodayPlanProps {
  todayKey: string;
  now: number;
  day: StudyDay | undefined;
  availability: DayAvailability;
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
  onChange: (patch: Partial<Pick<StudyDay, "sessions" | "isRested" | "availability" | "isLightened">>) => void;
}

const mainButton = "w-full sm:w-auto min-h-[52px] px-7 text-base font-bold rounded-md bg-white text-primary";
const subButton = "flex-1 sm:flex-none min-h-[52px] px-4 text-base font-semibold rounded-md bg-hero-soft text-hero-ink";

function Hero({ mood, eyebrow, title, detail, steps, children }: { mood: MascotMood; eyebrow: string; title: string; detail?: ReactNode; steps?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label="오늘 할 일" className="relative p-5 sm:p-6 rounded-lg shadow-card bg-hero text-hero-ink">
      {/* 카드 위에 올라앉는다 */}
      <Mascot mood={mood} className="absolute right-5 bottom-full w-20 -mb-0.5" />
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <AppIcon name="clock" size={16} />
        {eyebrow}
      </p>
      <h2 className="mt-1 text-2xl leading-snug font-bold tracking-tight text-hero-ink">{title}</h2>
      {detail && <div className="mt-1 text-base font-semibold">{detail}</div>}
      {steps}
      <div className="mt-5 flex flex-wrap items-center gap-2">{children}</div>
    </section>
  );
}

/** 오늘 할 일과 끝낼 시간. 시작하면 남은 시간과 지금 할 차례를 보여준다 */
export function TodayPlan({ todayKey, now, day, availability, fixedBlock, taskBlocks, fill, canLighten, isStudied, weekMessage, onChange }: TodayPlanProps) {
  const [pickedKind, setPickedKind] = useState<StudyBlock["kind"] | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [wantsMore, setWantsMore] = useState(false);
  const [skipsFill, setSkipsFill] = useState(false);

  const sessions = day?.sessions ?? [];
  const running = sessions.find((session) => !isSessionDone(session, now));

  const replaceSession = (id: string, next: StudySession[]) => onChange({ sessions: sessions.flatMap((item) => (item.id === id ? next : [item])) });

  const toggle = (session: StudySession, index: number) => {
    setWantsMore(false);
    replaceSession(session.id, [toggleStep(session, index, now)]);
  };

  if (running) {
    const doneCount = running.steps.filter((step) => step.isDone).length;
    return (
      <Hero
        mood="focus"
        eyebrow={`${formatClock(running.endsAt)}에 끝나요`}
        title={`${Math.ceil((running.endsAt - now) / MINUTE_MS)}분 남았어요`}
        detail={running.steps.length > 0 ? `${running.label}, ${running.steps.length}개 중 ${doneCount}개 했어요` : running.label}
        steps={running.steps.length > 0 && <StepList steps={running.steps} isRunning onToggle={(index) => toggle(running, index)} />}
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

  const hours = getStudyHours(todayKey, availability);
  // 정한 시간이 지났으면 금요일이라도 더 권하지 않는다
  const nextFill = hours && now < hours.endsAt ? fill : null;
  const isFilling = isStudied && !wantsMore && nextFill !== null && !skipsFill;

  if (isStudied && !wantsMore && !isFilling) {
    return (
      <Hero mood="done" eyebrow="오늘 공부 끝" title="오늘도 해냈어요!" detail={weekMessage}
        steps={sessions
          .filter((session) => session.steps.length > 0)
          .map((session) => (
            <StepList key={session.id} steps={session.steps} onToggle={(index) => toggle(session, index)} />
          ))}
      >
        <button type="button" className={mainButton} onClick={() => setWantsMore(true)}>
          하나 더 하기
        </button>
      </Hero>
    );
  }

  if (availability === "off" && !isStudied && !wantsMore) {
    return (
      <Hero mood="rest" eyebrow="오늘은 쉬는 날" title="푹 쉬고 내일 만나요" detail={weekMessage}>
        <button type="button" className={mainButton} onClick={() => setWantsMore(true)}>
          그래도 공부하기
        </button>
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
  const endsAt = getSessionEnd(todayKey, availability, getTotalMinutes(block.steps), now);
  const steps = fitSteps(block.steps, Math.round((endsAt - now) / MINUTE_MS));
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
          ? `${formatClock(hours.startsAt)} 시작, ${formatClock(hours.endsAt)}에 끝나요`
          : `지금 시작하면 ${formatClock(endsAt)}에 끝나요`
      }
      title={block.title}
      detail={detail}
      steps={<StepList steps={steps} onToggle={start} next={!isStudied && nextFill ? { label: nextFill.title, minutes: getTotalMinutes(nextFill.steps) } : undefined} />}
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
      {!isStudied && day?.isLightened && (
        <button type="button" className={subButton} onClick={() => onChange({ availability: "ok", isLightened: false })}>
          원래대로 하기
        </button>
      )}
      {canPick && (
        <button type="button" aria-expanded={isPicking} className={subButton} onClick={() => setIsPicking((prev) => !prev)}>
          다른 것 하기
        </button>
      )}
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

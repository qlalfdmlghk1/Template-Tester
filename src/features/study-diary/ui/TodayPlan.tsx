import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import type { DayAvailability, StudyDay, StudySession } from "@/entities/study-day/model/study-day.type";
import { WEEKDAY_STEPS, WEEKEND_STEP, formatClock, getSessionEnd, getStudyHours, isSessionDone, isWeekend } from "../model/routine";
import type { Task } from "../model/routine";
import { Mascot } from "./Mascot";
import type { MascotMood } from "./Mascot";

const MINUTE_MS = 60 * 1000;

interface TodayPlanProps {
  todayKey: string;
  now: number;
  day: StudyDay | undefined;
  availability: DayAvailability;
  /** 이번 주 평일에 끝낸 할 일 번호 */
  doneSteps: ReadonlySet<number>;
  /** 시작을 누르지 않았어도 오늘 공부한 흔적이 있는지 */
  isStudied: boolean;
  weekMessage: string;
  getTask: (step: number) => Task;
  onChange: (patch: Partial<Pick<StudyDay, "sessions" | "isRested">>) => void;
}

const mainButton = "min-h-[52px] px-6 text-base font-bold rounded-full bg-white text-primary shadow-[0_3px_0_rgba(0,0,0,0.2)] active:translate-y-[3px] active:shadow-none";
const subButton = "min-h-[44px] px-3 text-sm font-semibold rounded-md text-white underline-offset-4 hover:underline";

function Hero({ mood, eyebrow, title, detail, children }: { mood: MascotMood; eyebrow: string; title: string; detail?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label="오늘 할 일" className="relative p-5 sm:p-6 rounded-lg shadow-card bg-primary text-white">
      {/* 카드 위에 올라앉는다 */}
      <Mascot mood={mood} className="absolute right-5 bottom-full w-20 -mb-0.5" />
      <p className="text-sm font-semibold">{eyebrow}</p>
      <h2 className="mt-1 text-2xl leading-snug font-bold tracking-tight text-white">{title}</h2>
      {detail && <div className="mt-1 text-base">{detail}</div>}
      <div className="mt-5 flex flex-wrap items-center gap-2">{children}</div>
    </section>
  );
}

/** 오늘 할 일 하나와 끝낼 시간. 시작하면 남은 시간을 보여준다 */
export function TodayPlan({ todayKey, now, day, availability, doneSteps, isStudied, weekMessage, getTask, onChange }: TodayPlanProps) {
  const [pickedStep, setPickedStep] = useState<number | null>(null);
  const [isPicking, setIsPicking] = useState(false);
  const [wantsMore, setWantsMore] = useState(false);

  const sessions = day?.sessions ?? [];
  const running = sessions.find((session) => !isSessionDone(session, now));

  const replaceSession = (id: string, next: StudySession[]) => onChange({ sessions: sessions.flatMap((item) => (item.id === id ? next : [item])) });

  if (running) {
    const task = getTask(running.step);
    return (
      <Hero
        mood="focus"
        eyebrow={`${formatClock(running.endsAt)}에 끝나요`}
        title={`${Math.ceil((running.endsAt - now) / MINUTE_MS)}분 남았어요`}
        detail={
          <>
            {running.label}
            {task.path && task.target === running.target && (
              <Link to={task.path} className="ml-2 font-semibold underline underline-offset-4">
                보러 가기
              </Link>
            )}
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

  if (isStudied && !wantsMore) {
    return (
      <Hero mood="done" eyebrow="오늘 공부 끝" title="오늘도 해냈어요!" detail={weekMessage}>
        <button type="button" className={mainButton} onClick={() => setWantsMore(true)}>
          하나 더 하기
        </button>
      </Hero>
    );
  }

  if ((day?.isRested || availability === "off") && !isStudied && !wantsMore) {
    return (
      <Hero mood="rest" eyebrow={day?.isRested ? "오늘은 쉬는 날" : "약속이 있는 날"} title="푹 쉬고 내일 만나요" detail={weekMessage}>
        <button
          type="button"
          className={mainButton}
          onClick={() => {
            setWantsMore(true);
            if (day?.isRested) onChange({ isRested: false });
          }}
        >
          그래도 공부하기
        </button>
      </Hero>
    );
  }

  const remainingSteps = isWeekend(todayKey) ? [WEEKEND_STEP] : WEEKDAY_STEPS.filter((step) => !doneSteps.has(step));
  // 넷을 다 끝냈으면 새 문제를 권한다
  const steps = remainingSteps.length > 0 ? remainingSteps : WEEKDAY_STEPS.slice(-1);
  const step = pickedStep !== null && steps.includes(pickedStep) ? pickedStep : steps[0];
  const task = getTask(step);
  const hours = getStudyHours(todayKey, availability);
  const endsAt = getSessionEnd(todayKey, availability, now);

  const start = () => {
    setIsPicking(false);
    onChange({
      isRested: false,
      sessions: [
        ...sessions,
        {
          id: `${now}-${sessions.length}`,
          step,
          label: task.detail && task.target ? `${task.label}: ${task.detail}` : task.label,
          target: task.target,
          startedAt: now,
          endsAt,
          endedAt: null,
        },
      ],
    });
  };

  return (
    <Hero
      mood="ready"
      eyebrow={hours && now < hours.startsAt ? `${formatClock(hours.startsAt)} 시작, ${formatClock(hours.endsAt)}에 끝나요` : `지금 시작하면 ${formatClock(endsAt)}에 끝나요`}
      title={task.label}
      detail={task.detail}
    >
      <button type="button" className={mainButton} onClick={start}>
        시작
      </button>
      {!isStudied && (
        <button type="button" className={subButton} onClick={() => onChange({ isRested: true })}>
          오늘은 쉬기
        </button>
      )}
      {steps.length > 1 && (
        <button type="button" aria-expanded={isPicking} className={subButton} onClick={() => setIsPicking((prev) => !prev)}>
          다른 것 하기
        </button>
      )}
      {isPicking && steps.length > 1 && (
        <ul className="basis-full mt-2 list-none">
          {steps.map((item) => {
            const option = getTask(item);
            return (
              <li key={item} className="border-t border-white/25">
                <button
                  type="button"
                  aria-pressed={item === step}
                  className={cn("w-full min-h-[48px] py-2 text-left text-base", item === step && "font-bold")}
                  onClick={() => {
                    setPickedStep(item);
                    setIsPicking(false);
                  }}
                >
                  {option.label}
                  {option.detail && <span className="block text-sm font-normal">{option.detail}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Hero>
  );
}

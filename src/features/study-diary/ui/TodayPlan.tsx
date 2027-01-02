import { Link } from "react-router-dom";
import { cn } from "@/shared/lib/cn";
import { DEFAULT_HOME_AT, formatClock, getDeadline, getTotalMinutes, isBedtime, isWrapUpTime } from "../model/routine";
import { countRequired } from "../model/carry";
import type { CommuteQuestion } from "../model/commute";
import type { DayPlanTask } from "../model/routine";
import type { TodayPlanSource, TodayPlanState } from "../model/useTodayPlan";
import { CommuteRow, DoneRow } from "./CommuteCard";
import { Hero } from "./Hero";
import { HomeTimePicker } from "./HomeTimePicker";
import { StepList } from "./StepList";

interface TodayPlanProps extends Omit<TodayPlanSource, "fixedBlock" | "taskBlocks" | "fill" | "activity" | "jsStep" | "carried"> {
  plan: TodayPlanState;
  canLighten: boolean;
  weekMessage: string;
  /** 이동할 때 볼 면접 질문. 이동하지 않는 날에는 없다 */
  commute?: CommuteQuestion[];
  /** 체크하지 않았어도 기록으로 아는 오늘 한 공부 */
  doneTasks: DayPlanTask[];
}

// 버튼이 폭을 나눠 채운다. 셋 이상이면 가장 중요한 버튼이 첫 줄을 혼자 쓴다
const mainButton = "flex-1 [&:nth-last-child(n+3)]:basis-full min-h-[52px] px-3 text-base whitespace-nowrap font-bold rounded-md bg-white text-primary";
const subButton = "flex-1 min-h-[52px] px-2 text-sm sm:text-base whitespace-nowrap font-semibold rounded-md bg-hero-soft text-hero-ink";

/** 오늘 할 일과 끝낼 시간 */
export function TodayPlan({ plan, todayKey, now, day, availability, homeAt, canLighten, isStudied, weekMessage, commute, doneTasks, onChange }: TodayPlanProps) {
  const {
    sessions, running, block, steps, options, hours, endsAt, nextFill, isFree, isFilling, isLoose, isPartlyDone, isResting, required, leftCount, hiddenCount,
    wantsMore, setWantsMore, isPicking, setIsPicking, setPickedKind, setSkipsFill, setShowsAllCarried, toggle, check, drop, dropFrom, isDoing, setDoing,
  } = plan;
  const doing = { isDoing, onDoing: setDoing };

  const commuteRow = commute && <CommuteRow items={commute} />;

  if (running) {
    const { done: doneCount, total } = countRequired(running.steps, todayKey);
    return (
      <Hero
        mood="focus"
        eyebrow={isWrapUpTime(todayKey, now) ? `이제 마무리해요, ${formatClock(getDeadline(todayKey))}까지예요` : "오늘의 학습"}
        title={total > 0 ? `${total}개 중 ${doneCount}개 완료` : running.label}
        detail={total > 0 && doneCount === total ? "오늘의 학습은 완료했어요. 남은 것은 선행 학습이에요" : undefined}
        steps={
          <>
            {running.steps.length > 0 && <StepList steps={running.steps} todayKey={todayKey} {...doing} onToggle={(index) => toggle(running, index)} onDrop={(index) => dropFrom(running, index)} />}
            {commuteRow}
          </>
        }
      >
        {null}
      </Hero>
    );
  }

  // 정한 시간이 지났으면 금요일이라도 더 권하지 않는다
  const homePicker = homeAt !== null && !isStudied && (
    <div className="flex flex-wrap items-center gap-2 basis-full mt-1 p-3 rounded-md bg-surface">
      <HomeTimePicker value={homeAt} isDayOff={isFree} onChange={(next) => onChange({ availability: "plans", homeAt: next })} />
      <button type="button" className="min-h-[44px] text-sm font-semibold text-primary" onClick={() => onChange({ availability: null, homeAt: null })}>
        약속이 없어졌어요
      </button>
    </div>
  );
  if (isStudied && !wantsMore && !isFilling && !isPartlyDone) {
    const stepped = sessions.filter((session) => session.steps.length > 0);
    const list = (
      <>
        {isLoose && leftCount > 0 && <StepList steps={steps} todayKey={todayKey} {...doing} onToggle={check} />}
        {stepped.map((session) => (
          // 순서가 하나뿐이면 무엇을 한 것인지 알 수 있게 공부 이름으로 보여준다
          <StepList key={session.id} steps={session.steps.length === 1 ? [{ ...session.steps[0], label: session.label }] : session.steps} todayKey={todayKey} {...doing} onToggle={(index) => toggle(session, index)} onDrop={(index) => dropFrom(session, index)} />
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
    if (leftCount > 0) {
      const title = `오늘의 학습 ${required.total}개 중 ${required.done}개 완료`;
      if (isBedtime(todayKey, now)) {
        return (
          <Hero mood="rest" eyebrow="오늘 학습 종료" title={title} detail="푹 자고 내일 이어서 해요" steps={list}>
            {null}
          </Hero>
        );
      }
      return (
        <Hero mood="ready" eyebrow="오늘의 학습" title={title} detail={`남은 ${leftCount}개는 언제든 이어서 하면 돼요`} steps={list}>
          <button type="button" className={subButton} onClick={() => setWantsMore(true)}>
            학습 추가하기
          </button>
        </Hero>
      );
    }
    // 못 본 질문은 내일로 넘어가니, 잘 시간이 지나면 남았다고 하지 않는다
    const left = isBedtime(todayKey, now) ? [] : (commute ?? []).filter((item) => !item.isDone);
    if (left.length > 0) {
      return (
        <Hero mood="ready" eyebrow="오늘의 학습" title={`면접 질문 ${left.length}개만 더 보면 오늘의 학습 완료!`} detail="집에 갈 때 보면 돼요. 못 보면 다음 날로 넘어가요." steps={list}>
          <Link to={`/interview?read=${encodeURIComponent(left[0].id)}`} className={cn(mainButton, "inline-flex items-center justify-center")}>
            면접 질문 보기
          </Link>
          <button type="button" className={subButton} onClick={() => setWantsMore(true)}>
            학습 추가하기
          </button>
        </Hero>
      );
    }
    return (
      <Hero mood="done" eyebrow="학습 완료" title="오늘의 학습을 모두 완료했어요!" detail={weekMessage} steps={list}>
        <button type="button" className={mainButton} onClick={() => setWantsMore(true)}>
          학습 추가하기
        </button>
      </Hero>
    );
  }

  if (isResting) {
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

  // 순서 목록에 이미 나온 내용은 제목 아래에 다시 적지 않는다
  const detail = steps.some((step) => block.detail && step.label.includes(block.detail)) ? null : block.detail;
  const canPick = !isFilling && options.length > 1;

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
          <StepList steps={steps} todayKey={todayKey} {...doing} onToggle={check} onDrop={(index) => onChange(drop(steps[index]))} next={!isStudied && nextFill ? { label: nextFill.title, minutes: getTotalMinutes(nextFill.steps) } : undefined} />
          {hiddenCount > 0 && (
            <button type="button" className="flex items-center w-full min-h-[48px] mt-2 px-4 text-base font-semibold text-left rounded-md bg-hero-soft" onClick={() => setShowsAllCarried(true)}>
              밀린 학습 {hiddenCount}개 더 보기
            </button>
          )}
          {commuteRow}
        </>
      }
    >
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

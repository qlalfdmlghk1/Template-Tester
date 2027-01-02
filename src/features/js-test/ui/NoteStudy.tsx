import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import AppProgressRing from "@/shared/ui/atoms/AppProgressRing/AppProgressRing";
import { cn } from "@/shared/lib/cn";
import { getJsItem } from "@/entities/js-test/model/items";
import { getNoteDays, getTopicNames, getVariant } from "@/entities/js-test/model/jsTest";
import { getJsQuestion } from "@/entities/js-test/model/questions";
import { JS_TOPICS } from "@/entities/js-test/model/topics";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { NoteCard } from "./NoteCard";

interface NoteStudyProps {
  state: JsTest;
  /** 처음 열 유형. 없으면 외울 차례부터 연다 */
  topic?: number;
  onPass: (id: string) => void;
  onToggleHard: (id: string) => void;
  onFocus: (id: string) => void;
  onRetest: () => void;
}

function Star({ isFilled }: { isFilled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("w-5 h-5", isFilled && "text-yellow-400")} fill={isFilled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
      <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
    </svg>
  );
}

/** 약점을 날마다 나눠 하나씩 외운다. 날과 번호를 눌러 옮겨 다닌다 */
export function NoteStudy({ state, topic, onPass, onToggleHard, onFocus, onRetest }: NoteStudyProps) {
  const days = getNoteDays(state).map((ids) => ids.filter((id) => getJsItem(id)));
  const isPassed = (id: string) => state.passedNotes.includes(id);
  const findDay = () => days.findIndex((ids) => !ids.every(isPassed));

  const picked = days.flat().filter((id) => getJsItem(id)!.topic === topic);
  const pickedId = picked.find((id) => !isPassed(id)) ?? picked[0];

  const [day, setDay] = useState(() => Math.max(0, pickedId ? days.findIndex((ids) => ids.includes(pickedId)) : findDay()));
  const [currentId, setCurrentId] = useState(() => pickedId ?? days[day].find((id) => !isPassed(id)) ?? days[day][0]);
  const [isDone, setIsDone] = useState(false);

  // 모아 보는 동안 표시를 꺼도 목록에서 바로 사라지지 않게 열 때 정한다
  const [hardView, setHardView] = useState<string[] | null>(null);
  const hardIds = days.flat().filter((id) => state.hardIds?.includes(id));
  const isHard = hardIds.includes(currentId);

  const ids = hardView ?? days[day];
  const index = ids.indexOf(currentId);
  const item = getJsItem(currentId)!;
  const nextId = hardView ? ids[index + 1] : [...ids.slice(index + 1), ...ids.slice(0, index)].find((id) => !isPassed(id));
  const nextDay = findDay();

  const openDay = (next: number) => {
    setHardView(null);
    setDay(next);
    setCurrentId(days[next].find((id) => !isPassed(id)) ?? days[next][0]);
    setIsDone(false);
  };
  const openHard = () => {
    setHardView(hardIds);
    setCurrentId(hardIds[0]);
    setIsDone(false);
  };
  const next = () => (nextId ? setCurrentId(nextId) : setIsDone(true));

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <ul className="grid gap-2 sm:gap-3 list-none" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {days.map((group, order) => {
          const passed = group.filter(isPassed).length;
          return (
            <li key={group[0]}>
              <button
                type="button"
                aria-pressed={!hardView && order === day}
                aria-label={`${order + 1}일차, ${getTopicNames(group).join(", ")}, ${group.length}개 중 ${passed}개 외움`}
                onClick={() => openDay(order)}
                className={cn("flex flex-col items-center w-full h-full px-1 sm:px-2 py-3 sm:py-4 rounded-md sm:rounded-lg bg-surface shadow-card border-2", !hardView && order === day ? "border-primary" : "border-transparent")}
              >
                <span className={cn("mb-2 sm:mb-3 text-sm sm:text-base font-semibold", !hardView && order === day ? "text-primary" : "text-text")}>{order + 1}일차</span>
                <AppProgressRing value={passed} total={group.length} className="w-12 h-12 sm:w-16 sm:h-16">
                  {passed === group.length ? (
                    <AppIcon name="check" size={24} />
                  ) : (
                    <>
                      <strong className="text-base sm:text-lg leading-none text-text tabular-nums">{passed}</strong>
                      <span className="text-[11px] sm:mt-0.5 sm:text-xs leading-none text-textSecondary tabular-nums">/ {group.length}</span>
                    </>
                  )}
                </AppProgressRing>
                <span className="hidden sm:block mt-3 text-sm leading-snug text-center text-textSecondary break-keep">{getTopicNames(group).join(", ")}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {(hardIds.length > 0 || hardView) && (
        <button
          type="button"
          aria-pressed={Boolean(hardView)}
          onClick={() => (hardView ? openDay(day) : openHard())}
          className={cn(
            "flex items-center justify-center gap-2 w-full min-h-[48px] px-4 text-base font-semibold rounded-md sm:rounded-lg bg-surface shadow-card border-2",
            hardView ? "border-primary text-primary" : "border-transparent text-text",
          )}
        >
          <Star isFilled />
          {hardView ? "전체로 돌아가기" : `다시 볼 것 ${hardIds.length}개만 보기`}
        </button>
      )}

      <section aria-label={hardView ? "다시 볼 것 외우기" : `${day + 1}일차 외우기`} className="p-5 sm:p-8 bg-surface rounded-lg shadow-card">
        {isDone && hardView ? (
          <div className="py-6 text-center">
            <h2 className="text-xl font-bold text-text">표시한 것을 다 봤어요!</h2>
            <p className="mt-1 text-base text-textSecondary">{hardIds.length > 0 ? "아직 어려우면 집중 훈련으로 손에 익혀요." : "표시한 것이 이제 없어요."}</p>
            <ActionBar className="mt-5">
              <AppButton size="lg" variant="outline" color="gray" onClick={() => openDay(day)}>
                전체로 돌아가기
              </AppButton>
              {hardIds.length > 0 && (
                <AppButton size="lg" onClick={() => onFocus(hardIds[0])}>
                  집중 훈련 하기
                </AppButton>
              )}
            </ActionBar>
          </div>
        ) : isDone ? (
          <div className="py-6 text-center">
            <h2 className="text-xl font-bold text-text">{nextDay === -1 ? "약점을 다 외웠어요!" : `${day + 1}일차를 다 외웠어요!`}</h2>
            <p className="mt-1 text-base text-textSecondary">{nextDay === -1 ? "이제 다른 문제로 정말 외웠는지 봐요." : `${nextDay + 1}일차는 내일 해도 돼요.`}</p>
            <AppButton fullWidth className="mt-5" size="lg" {...(nextDay !== -1 && { variant: "outline", color: "gray" })} onClick={() => (nextDay === -1 ? onRetest() : openDay(nextDay))}>
              {nextDay === -1 ? "재시험 보러 가기" : `${nextDay + 1}일차 미리 하기`}
            </AppButton>
          </div>
        ) : (
          <>
            <ul className="flex flex-wrap justify-center gap-1.5 sm:gap-1 list-none">
              {ids.map((id, order) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={id === currentId}
                    aria-label={`${order + 1}번${isPassed(id) ? ", 외움" : ""}${hardIds.includes(id) ? ", 나중에 다시 보기" : ""}`}
                    onClick={() => setCurrentId(id)}
                    className={cn(
                      "relative flex items-center justify-center w-8 h-8 rounded-full text-sm tabular-nums",
                      isPassed(id) ? "bg-hero text-hero-ink" : "bg-gray-100 text-textSecondary",
                      id === currentId && "ring-2 ring-primary font-bold",
                      id === currentId && (isPassed(id) ? "ring-offset-2 ring-offset-surface" : "text-text"),
                    )}
                  >
                    {isPassed(id) ? <AppIcon name="check" size={16} /> : order + 1}
                    {hardIds.includes(id) && <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-yellow-400 border-2 border-surface" />}
                  </button>
                </li>
              ))}
            </ul>
            <div className="relative flex items-center sm:justify-center min-h-[44px] mt-4 mb-1">
              <p className="text-sm font-semibold text-primary">{JS_TOPICS[item.topic]}</p>
              <button
                type="button"
                aria-pressed={isHard}
                onClick={() => onToggleHard(currentId)}
                className={cn("absolute right-0 inset-y-0 flex items-center gap-1 text-sm", isHard ? "font-semibold text-text" : "text-textSecondary")}
              >
                <Star isFilled={isHard} />
                나중에 다시 보기
              </button>
            </div>
            <NoteCard
              key={currentId}
              item={item}
              question={getJsQuestion(currentId, getVariant(state.test, currentId))}
              myAnswer={state.test.results[currentId]?.isCorrect ? null : (state.test.answers[currentId] ?? "")}
              isPassed={isPassed(currentId)}
              nextLabel={nextId ? "다음 것 외우기" : hardView ? "다 봤어요" : `${day + 1}일차 완료`}
              onPass={() => onPass(currentId)}
              onNext={next}
              onFocus={() => onFocus(currentId)}
            />
          </>
        )}
      </section>
    </div>
  );
}

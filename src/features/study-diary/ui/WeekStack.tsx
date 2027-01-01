import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { WEEKDAY_LABELS, getWeekday, parseDateKey } from "@/shared/lib/date";
import type { CommuteQuestion } from "../model/commute";
import { formatMinutes, getPlannedMinutes } from "../model/routine";
import type { DayPlan } from "../model/routine";
import { getWeekStacks } from "../model/weekStack";
import type { StudyBlockItem } from "../model/weekStack";
import { Mascot, SmileStamp } from "./Mascot";
import { isMotionReduced, loadGsap } from "./gsap";
import type { Timeline } from "./gsap";
import { getArea } from "./planStyle";
import { GROUND, SKIES, STARS } from "./sky";

interface WeekStackProps {
  plans: DayPlan[];
  todayKey: string;
  commuteQuestions: ReadonlyMap<string, CommuteQuestion[]>;
  isReviewLeft: boolean;
  /** 아래 요일 칸과 너비를 맞춘다 */
  columns: string;
}

function Block({ block }: { block: StudyBlockItem }) {
  const { block: color, icon, label } = getArea(block.area);
  return (
    <span
      data-stack="block"
      className={cn("flex items-center justify-center gap-1.5 w-full h-7 sm:h-9 rounded-sm text-sm font-bold whitespace-nowrap", !block.isDone && "border-2 border-dashed")}
      // 하늘에 섞이지 않게, 안 한 것은 어두운 바탕에 테두리만 두고 한 것은 색을 채운다
      style={block.isDone ? { background: color, color: "#3B2A20", boxShadow: "0 0 0 2px #24103059, inset 0 3px 0 #FFFFFF59" } : { background: "#241030B3", borderColor: color, color }}
    >
      <AppIcon name={block.isDone ? "check" : icon} size={16} />
      {block.area && <span className="hidden lg:inline">{label}</span>}
    </span>
  );
}

/** 요일마다 할 일이 블록으로 쌓이고, 한 것은 색이 찬다. 지우개는 오늘 위에 서 있다 */
export function WeekStack({ plans, todayKey, commuteQuestions, isReviewLeft, columns }: WeekStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [isWaiting, setIsWaiting] = useState(() => !isMotionReduced());
  const stacks = getWeekStacks({ plans, commuteQuestions });
  const blocks = stacks.flatMap((stack) => stack.blocks);
  const doneCount = blocks.filter(({ isDone }) => isDone).length;
  const isPast = plans[6].dateKey < todayKey;
  const isNext = plans[0].dateKey > todayKey;
  const flagDate = stacks.filter((stack) => stack.blocks.length > 0).at(-1)?.dateKey;
  const planned = getPlannedMinutes(plans);
  const minutes = planned.reduce((sum, each) => sum + each.minutes, 0);

  // 처음 볼 때 블록이 월요일부터 떨어져 쌓인다
  useEffect(() => {
    const root = rootRef.current;
    if (!root || isMotionReduced()) return;
    let isActive = true;
    let timeline: Timeline | undefined;
    loadGsap()
      .then((gsap) => {
        if (!isActive) return;
        const select = gsap.utils.selector(root);
        timeline = gsap
          .timeline()
          .from(select("[data-stack=block]"), { y: -180, opacity: 0, duration: 0.55, ease: "bounce.out", stagger: 0.05 })
          .from(select("[data-stack=top]"), { y: -60, opacity: 0, duration: 0.5, ease: "back.out(2)", stagger: 0.08 }, "-=0.35");
      })
      .catch((error) => console.error("움직임 불러오기 실패:", error))
      .finally(() => isActive && setIsWaiting(false));
    return () => {
      isActive = false;
      timeline?.progress(1).kill();
    };
  }, []);

  const headline = isNext ? `블록 ${blocks.length}개를 쌓을 거예요` : doneCount === blocks.length && blocks.length > 0 ? "블록을 다 쌓았어요!" : null;

  return (
    <div className="relative -mx-5 sm:-mx-6 mt-5 overflow-hidden text-[#FFFFFF]" style={{ background: GROUND }}>
      <div aria-hidden="true" className="absolute inset-0 bottom-[68px]" style={{ background: SKIES[0] }}>
        {STARS.map(({ left, top, size, delay }) => (
          <span key={`${left}-${top}`} className="absolute rounded-full bg-[#FFFFFF] opacity-80 motion-safe:animate-twinkle" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }} />
        ))}
      </div>

      <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-5 sm:px-6 pt-5">
        <p className="text-lg sm:text-xl font-bold leading-none">
          {headline ?? (
            <>
              <strong className="text-4xl sm:text-5xl tracking-tight tabular-nums">{doneCount}</strong>
              <span className="tabular-nums"> / {blocks.length} 블록 쌓았어요</span>
            </>
          )}
        </p>
        {minutes > 0 && !isPast && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 list-none text-sm">
            <li className="w-full sm:w-auto font-bold">남은 학습 {formatMinutes(minutes)}</li>
            {planned.map(({ area, minutes: each }) => (
              <li key={area ?? "other"} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: getArea(area).block }} />
                {getArea(area).label} {formatMinutes(each)}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        ref={rootRef}
        aria-hidden="true"
        className={cn("relative grid grid-cols-7 lg:[grid-template-columns:var(--week-columns)] px-3 sm:px-4 mt-3", isWaiting && "[&_[data-stack]]:opacity-0")}
        style={{ "--week-columns": columns } as CSSProperties}
      >
        {stacks.map(({ dateKey, blocks: items, isComplete, isRest }) => {
          const isToday = dateKey === todayKey;
          return (
            <div key={dateKey} className="flex flex-col min-w-0">
              <div className={cn("flex flex-col flex-1 justify-end items-center min-h-[150px] sm:min-h-[190px] pt-3 px-1 lg:px-2 rounded-t-md", isToday && "bg-[#FFFFFF1F]")}>
                {isToday ? (
                  <span data-stack="top" className="block w-9 sm:w-14 -mb-0.5">
                    <Mascot mood={isComplete && !isReviewLeft ? "done" : "ready"} className="w-full h-auto" />
                  </span>
                ) : isComplete ? (
                  <span data-stack="top" className="block w-7 h-7 sm:w-9 sm:h-9 mb-1 rounded-full bg-[#FF9A4D] text-[#3B2A20]">
                    <SmileStamp />
                  </span>
                ) : (
                  dateKey === flagDate && (
                    <svg data-stack="top" viewBox="0 0 28 34" className="w-6 sm:w-8 overflow-visible">
                      <path d="M4 34V2" stroke="#FFF6E3" strokeWidth={2.5} strokeLinecap="round" />
                      <path d="M5 2h20l-5 7 5 7H5z" fill="#FF5A36" className="motion-safe:animate-wave" style={{ transformBox: "fill-box", transformOrigin: "0% 50%" }} />
                    </svg>
                  )
                )}
                {isRest && items.length === 0 && <span className="pb-3 text-xs">쉼</span>}
                <div className="flex flex-col-reverse gap-1 w-full">
                  {items.map((block, index) => (
                    <Block key={index} block={block} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-center h-[68px] pt-2" style={{ background: GROUND }}>
                <span className={cn("text-sm leading-tight", isToday && "font-bold")}>{isToday ? "오늘" : WEEKDAY_LABELS[getWeekday(dateKey)]}</span>
                <span className={cn("flex items-center justify-center w-8 h-8 mt-0.5 rounded-full text-base font-bold tabular-nums", isToday && "bg-[#FF9A4D] text-[#3B2A20]")}>{parseDateKey(dateKey).day}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

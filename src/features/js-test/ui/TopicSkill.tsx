import { useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppChart } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { AppModal } from "@/shared/ui/molecules/AppModal";
import { cn } from "@/shared/lib/cn";
import { JS_IDS } from "@/entities/js-test/model/items";
import { REVIEW_COUNT, getFadingIds, getTopicFocusIds, getWeakIds } from "@/entities/js-test/model/jsTest";
import { getTopicOf } from "@/entities/js-test/model/topics";
import { GOAL_RATE, getItemSkills, getRate, getTopicScores, isGoalMet, pickWeakTopics } from "@/entities/js-test/model/topicScore";
import type { ItemSkill, TopicCount, TopicScore, WeakTopic } from "@/entities/js-test/model/topicScore";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { getRadarOption, getTopicAt } from "../model/radarOption";

type View = "radar" | "bar" | "block";

const VIEWS: { value: View; label: string }[] = [
  { value: "radar", label: "밸런스" },
  { value: "block", label: "채우기" },
  { value: "bar", label: "취약한 순" },
];
/** 보는 모양을 그대로 본뜬 아이콘 */
const VIEW_ICONS: Record<View, ReactNode> = {
  radar: (
    <>
      <path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z" />
      <path d="m9 8 7 1.5-1 6-6.5-1z" fill="currentColor" />
    </>
  ),
  block: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="currentColor" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" fill="currentColor" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" fill="currentColor" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ),
  bar: <path d="M4 6h6M4 12h11M4 18h16" strokeWidth={3} />,
};
const HEIGHT = 310;
const GOAL = GOAL_RATE * 100;

const toText = ({ correct, solved }: TopicCount) => (solved > 0 ? `${correct}/${solved}` : "아직 안 풂");

interface ViewProps {
  scores: TopicScore[];
  onPick: (topic: number) => void;
}

/** 진단은 회색, 현재는 주황 */
function Legend({ isLine = false }: { isLine?: boolean }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 list-none text-sm text-text">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={"w-3 h-3 rounded-sm bg-gray-400"} />
        진단 때
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="w-3 h-3 rounded-sm bg-hero" />
        현재
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={isLine ? "w-6 border-t border-textSecondary" : "w-0.5 h-3.5 bg-text"} />
        목표 {GOAL}%
      </li>
    </ul>
  );
}

function RadarView({ scores, onPick }: ViewProps) {
  const getOption = useCallback((theme: ChartTheme) => getRadarOption(theme, scores), [scores]);
  return (
    <>
      <Legend isLine />
      {/* 키보드로는 다른 두 모양과 아래의 보완할 유형에서 고른다 */}
      <div
        className="-mx-3 sm:mx-0 cursor-pointer [&_*]:!cursor-pointer"
        onClick={(event) => {
          const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
          const index = getTopicAt(event.clientX - left, event.clientY - top, width, height, scores.length);
          if (index !== null) onPick(scores[index].topic);
        }}
      >
        <AppChart label="유형별로 맞힌 수와 푼 수" height={HEIGHT} getOption={getOption} rows={scores.map(({ name, test, now }) => [name, `진단 때 ${toText(test)}, 현재 ${toText(now)}`])} />
      </div>
    </>
  );
}

const rowClass = "block w-full px-2 py-2.5 text-left rounded-md hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** 낮은 유형부터 줄을 세워 무엇부터 할지 바로 보인다 */
function BarView({ scores, onPick }: ViewProps) {
  const sorted = [...scores].sort((a, b) => (getRate(a.now) ?? 101) - (getRate(b.now) ?? 101));
  return (
    <>
      <Legend />
      <ul className="mt-2 -mx-2 list-none">
        {sorted.map(({ topic, name, test, now }) => (
          <li key={topic}>
            <button type="button" onClick={() => onPick(topic)} className={rowClass}>
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-base font-semibold text-text">{name}</span>
                <span className={cn("shrink-0 text-base font-bold tabular-nums", isGoalMet(now) ? "text-primary" : "text-text")}>{now.solved > 0 ? `${getRate(now)}%` : "아직 안 풂"}</span>
              </span>
              {now.solved > 0 && (
                <span aria-hidden="true" className="relative block mt-2 py-0.5">
                  <span className="block h-3 rounded-full bg-gray-100 overflow-hidden">
                    <span className="block h-full rounded-full bg-hero" style={{ width: `${getRate(now)}%` }} />
                  </span>
                  <span className="block h-1.5 mt-1 rounded-full bg-gray-400" style={{ width: `${getRate(test)}%` }} />
                  <span className="absolute top-0 w-0.5 h-4 bg-text" style={{ left: `${GOAL}%` }} />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

const SKILLS: { value: ItemSkill; label: string; className: string }[] = [
  { value: "known", label: "알아요", className: "bg-hero" },
  { value: "fading", label: "잊을 때가 됐어요", className: "bg-brand-soft border-2 border-dashed border-hero" },
  { value: "wrong", label: "아직", className: "bg-gray-100" },
  { value: "unsolved", label: "안 풂", className: "border-2 border-dashed border-gray-400" },
];
const SKILL_CLASS = Object.fromEntries(SKILLS.map(({ value, className }) => [value, className])) as Record<ItemSkill, string>;
const SKILL_ORDER = SKILLS.map(({ value }) => value);

/** 문법 하나가 블록 하나. 맞히면 채워지고, 오래 안 보면 흐려지고, 틀리면 비워진다 */
function BlockView({ state, today, scores, onPick }: ViewProps & { state: JsTest; today: string }) {
  const skills = getItemSkills(state, JS_IDS, today);
  return (
    <>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 list-none text-sm text-text">
        {SKILLS.filter(({ value }) => value !== "unsolved" || skills.some(({ skill }) => skill === value)).map(({ value, label, className }) => (
          <li key={value} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("w-3.5 h-3.5 rounded-sm", className)} />
            {label}
          </li>
        ))}
      </ul>
      <ul className="grid sm:grid-cols-2 gap-x-4 mt-3 -mx-2 list-none">
        {scores.map(({ topic, name, now }) => {
          const items = skills.filter((item) => item.topic === topic).sort((a, b) => SKILL_ORDER.indexOf(a.skill) - SKILL_ORDER.indexOf(b.skill));
          return (
            <li key={topic}>
              <button type="button" onClick={() => onPick(topic)} className={rowClass}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-semibold text-text">{name}</span>
                  <span className={cn("shrink-0 text-sm tabular-nums", isGoalMet(now) ? "font-bold text-primary" : "text-textSecondary")}>
                    {now.correct} / {items.length}
                  </span>
                </span>
                <span aria-hidden="true" className="grid grid-cols-11 gap-1 mt-1.5">
                  {items.map(({ id, skill }) => (
                    <span key={id} className={cn("aspect-square rounded-sm", SKILL_CLASS[skill])} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** 약한 유형부터 바로 훈련을 시작한다 */
function WeakTopics({ items, onStart }: { items: WeakTopic[]; onStart: (topic: number) => void }) {
  if (items.length === 0) return <p className="mt-5 p-4 text-base font-semibold text-center rounded-md bg-brand-soft text-brand-ink">모든 유형이 {GOAL}%를 넘었어요! 이제 잊지 않게 지켜요.</p>;
  return (
    <section aria-label="취약 유형" className="mt-5 p-4 rounded-md bg-gray-50">
      <h3 className="text-base font-bold text-text">취약 유형부터 보완해요</h3>
      <ol className="mt-1 list-none divide-y divide-border">
        {items.map(({ topic, name, left }, index) => (
          <li key={topic} className="flex items-center gap-3 py-3 last:pb-0">
            <span aria-hidden="true" className={cn("flex items-center justify-center shrink-0 w-7 h-7 rounded-full text-sm font-bold", index === 0 ? "bg-hero text-hero-ink" : "bg-gray-100 text-textSecondary")}>
              {index + 1}
            </span>
            <p className="flex-1 min-w-0 text-base leading-snug">
              <span className="block font-semibold text-text break-keep">{name}</span>
              <span className="text-sm text-textSecondary tabular-nums">
                {left}개 더 알면 {GOAL}%
              </span>
            </p>
            <AppButton size="sm" aria-label={`${name} 훈련하기`} {...(index > 0 && { variant: "outline", color: "gray" })} className="shrink-0" onClick={() => onStart(topic)}>
              훈련하기
            </AppButton>
          </li>
        ))}
      </ol>
    </section>
  );
}

interface TopicSkillProps {
  state: JsTest;
  today: string;
  onOpenNote: (topic: number) => void;
  onFocusTopic: (ids: string[]) => void;
  /** 잊을 때가 된 문법만 다시 본다 */
  onReview: (ids: string[]) => void;
}

/** 유형별 성취도을 팔각형(밸런스), 막대(약한 순), 블록(채우기)으로 바꿔 본다. 유형을 누르면 그 유형만 훈련할 수 있다 */
export function TopicSkill({ state, today, onOpenNote, onFocusTopic, onReview }: TopicSkillProps) {
  const [view, setView] = useState<View>("radar");
  const [topic, setTopic] = useState<number | null>(null);
  const scores = useMemo(() => getTopicScores(state), [state]);
  const fadingIds = getFadingIds(state, JS_IDS, today);
  const metCount = scores.filter(({ now }) => isGoalMet(now)).length;

  const picked = topic === null ? null : scores[topic];
  const training = topic === null ? null : getTopicFocusIds(state, JS_IDS, topic);
  const hasNote = getWeakIds(state).some((id) => getTopicOf(id) === topic);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 mb-4">
        <h3 className="text-base font-bold text-text">
          유형별 성취도 <span className="ml-1 font-normal text-textSecondary">{VIEWS.find(({ value }) => value === view)!.label}</span>
        </h3>
        <div role="group" aria-label="보는 모양" className="flex gap-0.5 p-1 ml-auto rounded-md bg-gray-100">
          {VIEWS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              aria-label={label}
              title={label}
              onClick={() => setView(value)}
              className={cn("flex items-center justify-center w-11 h-9 rounded-sm", view === value ? "bg-surface text-primary shadow-card" : "text-textSecondary")}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                {VIEW_ICONS[value]}
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-base text-text">
          <span>모든 유형 {GOAL}% 넘기기</span>
          <span className="tabular-nums">
            <span className="text-xl font-bold text-primary">{metCount}</span> / {scores.length}
          </span>
        </p>
        <div aria-hidden="true" className="flex gap-1 mt-1.5">
          {scores.map(({ topic }, index) => (
            <span key={topic} className={cn("flex-1 h-2.5 rounded-full", index < metCount ? "bg-hero" : "bg-gray-100")} />
          ))}
        </div>
      </div>

      {fadingIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 p-4 rounded-md bg-brand-soft">
          <p className="text-base font-semibold text-brand-ink">잊을 때가 된 문법 {fadingIds.length}개</p>
          <AppButton onClick={() => onReview(fadingIds)}>{fadingIds.length > REVIEW_COUNT ? `${REVIEW_COUNT}개 다시 보기` : "지금 다시 보기"}</AppButton>
        </div>
      )}

      {view === "radar" && <RadarView scores={scores} onPick={setTopic} />}
      {view === "bar" && <BarView scores={scores} onPick={setTopic} />}
      {view === "block" && <BlockView state={state} today={today} scores={scores} onPick={setTopic} />}
      <p className="mt-2 text-sm text-center text-textSecondary">유형을 누르면 그 유형만 집중 훈련할 수 있어요.</p>

      <WeakTopics items={pickWeakTopics(scores)} onStart={(each) => onFocusTopic(getTopicFocusIds(state, JS_IDS, each).ids)} />

      {picked && training && (
        <AppModal
          size="sm"
          title={picked.name}
          description={`진단 때 ${toText(picked.test)}, 현재 ${toText(picked.now)}`}
          onClose={() => setTopic(null)}
          footer={
            <>
              {hasNote && (
                <AppButton variant="outline" color="gray" onClick={() => onOpenNote(picked.topic)}>
                  약점 노트 보기
                </AppButton>
              )}
              <AppButton onClick={() => onFocusTopic(training.ids)}>집중 훈련 시작</AppButton>
            </>
          }
        >
          <p className="text-base text-text">
            {training.isReview ? "모르는 게 없어요. 이 유형의 문법 " : "아직 못 맞힌 문법 "}
            <strong className="text-primary">{training.ids.length}개</strong>를 {training.isReview ? "한 번 더 복습해요." : "하나씩 이어서 훈련해요."}
          </p>
          <p className="text-base text-textSecondary">중간에 그만해도 마친 문법은 남아요.</p>
        </AppModal>
      )}
    </div>
  );
}

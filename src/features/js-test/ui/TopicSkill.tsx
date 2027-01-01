import { useCallback, useMemo, useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppChart } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { AppModal } from "@/shared/ui/molecules/AppModal";
import { cn } from "@/shared/lib/cn";
import { JS_IDS } from "@/entities/js-test/model/items";
import { getTopicFocusIds, getWeakIds } from "@/entities/js-test/model/jsTest";
import { getTopicOf } from "@/entities/js-test/model/topics";
import { getItemSkills, getRate, getTopicScores, pickTopics } from "@/entities/js-test/model/topicScore";
import type { ItemSkill, TopicCount, TopicPick, TopicScore } from "@/entities/js-test/model/topicScore";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { getRadarOption, getTopicAt } from "../model/radarOption";

type View = "radar" | "bar" | "block";

const VIEWS: { value: View; label: string }[] = [
  { value: "radar", label: "팔각형" },
  { value: "bar", label: "막대" },
  { value: "block", label: "블록" },
];
const HEIGHT = 310;

const toText = ({ correct, solved }: TopicCount) => (solved > 0 ? `${correct}/${solved}` : "아직 안 풂");

interface ViewProps {
  scores: TopicScore[];
  onPick: (topic: number) => void;
}

/** 진단은 회색, 재시험은 주황 */
function Legend({ scores, isLine = false }: { scores: TopicScore[]; isLine?: boolean }) {
  const hasRetest = scores.some(({ retest }) => retest.solved > 0);
  return (
    <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 list-none text-sm text-text">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={isLine ? "w-6 border-t-2 border-dashed border-textSecondary" : "w-3 h-3 rounded-sm bg-gray-400"} />
        진단
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className={isLine ? "w-6 border-t-[3px] border-primary" : "w-3 h-3 rounded-sm bg-hero"} />
        재시험{!hasRetest && " (아직 안 풂)"}
      </li>
    </ul>
  );
}

function RadarView({ scores, onPick }: ViewProps) {
  const getOption = useCallback((theme: ChartTheme) => getRadarOption(theme, scores), [scores]);
  return (
    <>
      <Legend scores={scores} isLine />
      {/* 키보드로는 막대와 블록, 아래의 강점과 약점에서 고른다 */}
      <div
        className="-mx-3 sm:mx-0 cursor-pointer"
        onClick={(event) => {
          const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
          const index = getTopicAt(event.clientX - left, event.clientY - top, width, height, scores.length);
          if (index !== null) onPick(scores[index].topic);
        }}
      >
        <AppChart label="유형별로 맞힌 수와 푼 수" height={HEIGHT} getOption={getOption} rows={scores.map(({ name, test, retest }) => [name, `진단 ${toText(test)}, 재시험 ${toText(retest)}`])} />
      </div>
    </>
  );
}

const rowClass = "block w-full px-2 py-2.5 text-left rounded-md hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** 낮은 유형부터 줄을 세워 무엇부터 할지 바로 보인다 */
function BarView({ scores, onPick }: ViewProps) {
  const getNow = ({ test, retest }: TopicScore) => getRate(retest.solved > 0 ? retest : test);
  const sorted = [...scores].sort((a, b) => (getNow(a) ?? 101) - (getNow(b) ?? 101));
  return (
    <>
      <Legend scores={scores} />
      <ul className="mt-2 -mx-2 list-none">
        {sorted.map((score) => {
          const { topic, name, test, retest } = score;
          const now = getNow(score);
          return (
            <li key={topic}>
              <button type="button" onClick={() => onPick(topic)} className={rowClass}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-semibold text-text">{name}</span>
                  <span className="shrink-0 text-base font-bold text-text tabular-nums">{now === null ? "아직 안 풂" : `${now}%`}</span>
                </span>
                {[
                  { label: "진단", count: test, color: "bg-gray-400" },
                  { label: "재시험", count: retest, color: "bg-hero" },
                ]
                  .filter(({ count }) => count.solved > 0)
                  .map(({ label, count, color }) => (
                    <span key={label} className="flex items-center gap-3 mt-1.5">
                      <span aria-hidden="true" className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden">
                        <span className={cn("block h-full rounded-full", color)} style={{ width: `${getRate(count)}%` }} />
                      </span>
                      <span className="w-10 text-sm text-right text-textSecondary tabular-nums">
                        <span className="sr-only">{label} </span>
                        {count.correct}/{count.solved}
                      </span>
                    </span>
                  ))}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const SKILLS: { value: ItemSkill; label: string; className: string }[] = [
  { value: "correct", label: "맞힘", className: "bg-hero" },
  { value: "trained", label: "훈련에서 맞힘", className: "bg-hero-soft border-2 border-hero" },
  { value: "wrong", label: "아직", className: "bg-gray-100" },
  { value: "unsolved", label: "안 풂", className: "border-2 border-dashed border-gray-400" },
];
const SKILL_CLASS = Object.fromEntries(SKILLS.map(({ value, className }) => [value, className])) as Record<ItemSkill, string>;
const SKILL_ORDER = SKILLS.map(({ value }) => value);

/** 문법 하나가 블록 하나. 훈련하거나 재시험에서 맞히면 채워진다 */
function BlockView({ state, scores, onPick }: ViewProps & { state: JsTest }) {
  const skills = getItemSkills(state, JS_IDS);
  const count = (skill: ItemSkill) => skills.filter((item) => item.skill === skill).length;
  const filled = count("correct") + count("trained");
  return (
    <>
      <p className="text-base text-center text-text">
        블록 {skills.length}개 중 <span className="text-xl font-bold text-primary tabular-nums">{filled}</span>개를 채웠어요
      </p>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2 list-none text-sm text-text">
        {SKILLS.filter(({ value }) => count(value) > 0 || value === "trained").map(({ value, label, className }) => (
          <li key={value} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("w-3.5 h-3.5 rounded-sm", className)} />
            {label}
          </li>
        ))}
      </ul>
      <ul className="grid sm:grid-cols-2 gap-x-4 mt-3 -mx-2 list-none">
        {scores.map(({ topic, name }) => {
          const items = skills.filter((item) => item.topic === topic).sort((a, b) => SKILL_ORDER.indexOf(a.skill) - SKILL_ORDER.indexOf(b.skill));
          const done = items.filter(({ skill }) => skill === "correct" || skill === "trained").length;
          return (
            <li key={topic}>
              <button type="button" onClick={() => onPick(topic)} className={rowClass}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-semibold text-text">{name}</span>
                  <span className="shrink-0 text-sm text-textSecondary tabular-nums">
                    {done} / {items.length}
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

function Picks({ title, items, empty, isWeak = false, onPick }: { title: string; items: TopicPick[]; empty: string; isWeak?: boolean; onPick: (topic: number) => void }) {
  return (
    <div className="min-w-0 p-3 sm:p-4 rounded-md bg-gray-50">
      <h3 className="text-sm font-semibold text-textSecondary">{title}</h3>
      {items.length === 0 && <p className="mt-2 text-base text-text break-keep">{empty}</p>}
      <ul className="mt-1 list-none">
        {items.map(({ topic, name, rate }) => (
          <li key={topic}>
            <button
              type="button"
              onClick={() => onPick(topic)}
              className={cn("flex flex-wrap items-center justify-between gap-x-2 w-full min-h-[44px] py-1 text-base underline underline-offset-4", isWeak ? "text-primary" : "text-text decoration-gray-400")}
            >
              <span className="min-w-0 font-semibold text-left break-keep">{name}</span>
              <span className="tabular-nums">{rate}%</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface TopicSkillProps {
  state: JsTest;
  onOpenNote: (topic: number) => void;
  onFocusTopic: (ids: string[]) => void;
}

/** 유형별 실력을 팔각형, 막대, 블록으로 바꿔 본다. 유형을 누르면 그 유형만 훈련할 수 있다 */
export function TopicSkill({ state, onOpenNote, onFocusTopic }: TopicSkillProps) {
  const [view, setView] = useState<View>("radar");
  const [topic, setTopic] = useState<number | null>(null);
  const scores = useMemo(() => getTopicScores(state), [state]);
  const { strong, weak } = pickTopics(scores);

  const picked = topic === null ? null : scores[topic];
  const training = topic === null ? null : getTopicFocusIds(state, JS_IDS, topic);
  const hasNote = getWeakIds(state).some((id) => getTopicOf(id) === topic);

  return (
    <div>
      <div role="group" aria-label="보는 모양" className="grid grid-cols-3 gap-1 p-1 mb-4 rounded-md bg-gray-100">
        {VIEWS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={view === value}
            onClick={() => setView(value)}
            className={cn("min-h-[40px] text-base rounded-sm", view === value ? "bg-surface font-bold text-primary shadow-card" : "text-textSecondary")}
          >
            {label}
          </button>
        ))}
      </div>

      {view === "radar" && <RadarView scores={scores} onPick={setTopic} />}
      {view === "bar" && <BarView scores={scores} onPick={setTopic} />}
      {view === "block" && <BlockView state={state} scores={scores} onPick={setTopic} />}
      <p className="mt-2 text-sm text-center text-textSecondary">유형을 누르면 그 유형만 집중 훈련할 수 있어요.</p>

      <div className="grid grid-cols-2 gap-2 sm:gap-3 mt-4">
        <Picks title="강점" items={strong} empty="아직 없어요" onPick={setTopic} />
        <Picks title="약점" items={weak} empty="없어요!" isWeak onPick={setTopic} />
      </div>

      {picked && training && (
        <AppModal
          size="sm"
          title={picked.name}
          description={`진단 ${toText(picked.test)}${picked.retest.solved > 0 ? `, 재시험 ${toText(picked.retest)}` : ""}`}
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
            {training.isReview ? "남은 약점이 없어요. 이 유형의 문법 " : "아직 못 맞힌 문법 "}
            <strong className="text-primary">{training.ids.length}개</strong>를 {training.isReview ? "한 번 더 복습해요." : "하나씩 이어서 훈련해요."}
          </p>
          <p className="text-base text-textSecondary">중간에 그만해도 마친 문법은 남아요.</p>
        </AppModal>
      )}
    </div>
  );
}

import { useCallback, useMemo } from "react";
import { AppChart } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { getTopicScores, pickTopics } from "@/entities/js-test/model/topicScore";
import type { TopicPick } from "@/entities/js-test/model/topicScore";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { getRadarOption } from "../model/radarOption";

interface TopicRadarProps {
  state: JsTest;
  /** 약점을 누르면 그 유형의 약점 노트를 연다 */
  onOpenNote: (topic: number) => void;
}

const HEIGHT = 310;

function Picks({ title, items, empty, onOpen }: { title: string; items: TopicPick[]; empty: string; onOpen?: (topic: number) => void }) {
  return (
    <div className="min-w-0 p-3 sm:p-4 rounded-md bg-gray-50">
      <h3 className="text-sm font-semibold text-textSecondary">{title}</h3>
      {items.length === 0 && <p className="mt-2 text-base text-text break-keep">{empty}</p>}
      <ul className="mt-1 list-none">
        {items.map(({ topic, name, rate }) => {
          const content = (
            <>
              <span className="min-w-0 font-semibold text-left break-keep">{name}</span>
              <span className="tabular-nums">{rate}%</span>
            </>
          );
          const line = "flex flex-wrap items-center justify-between gap-x-2 w-full min-h-[44px] py-1 text-base";
          return (
            <li key={topic}>
              {onOpen ? (
                <button type="button" aria-label={`${name} ${rate}%, 약점 노트 열기`} onClick={() => onOpen(topic)} className={`${line} text-primary underline underline-offset-4`}>
                  {content}
                </button>
              ) : (
                <p className={`${line} text-text`}>{content}</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 유형마다 처음 실력(진단)과 지금 실력(재시험)을 겹쳐 보여준다 */
export function TopicRadar({ state, onOpenNote }: TopicRadarProps) {
  const scores = useMemo(() => getTopicScores(state), [state]);
  const getOption = useCallback((theme: ChartTheme) => getRadarOption(theme, scores), [scores]);
  const { strong, weak } = pickTopics(scores);
  const hasRetest = scores.some(({ retest }) => retest.solved > 0);
  const toText = ({ correct, solved }: { correct: number; solved: number }) => (solved > 0 ? `${correct}/${solved}` : "아직 안 풂");

  return (
    <div>
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 list-none text-sm text-text">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="w-6 border-t-2 border-dashed border-textSecondary" />
          진단
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="w-6 border-t-[3px] border-primary" />
          재시험{!hasRetest && " (아직 안 풂)"}
        </li>
      </ul>
      <div className="-mx-3 sm:mx-0">
        <AppChart label="유형별로 맞힌 수와 푼 수" height={HEIGHT} getOption={getOption} rows={scores.map(({ name, test, retest }) => [name, `진단 ${toText(test)}, 재시험 ${toText(retest)}`])} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:gap-3 mt-2">
        <Picks title="강점" items={strong} empty="아직 없어요" />
        <Picks title="약점" items={weak} empty="없어요!" onOpen={onOpenNote} />
      </div>
    </div>
  );
}

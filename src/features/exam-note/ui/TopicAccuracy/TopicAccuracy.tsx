import { useMemo } from "react";
import { AppChart, ChartCard, getBarOption } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import type { ExamRecord } from "@/entities/exam-note/model/exam-note.type";
import { getTopicAccuracy } from "../../model/examStats";

/** 이보다 낮으면 약한 주제로 본다 (시험 기록 카드와 같은 기준) */
const WEAK_PERCENT = 70;

/** 영역별 정답률 — 낮은 것부터. 약한 주제만 진하게 그린다 */
export function TopicAccuracy({ records }: { records: ExamRecord[] }) {
  const topics = useMemo(() => getTopicAccuracy(records), [records]);
  const getOption = useMemo(() => {
    const items = topics.map(({ name, rate }) => ({ name, value: rate, isStrong: rate < WEAK_PERCENT }));
    return (theme: ChartTheme) => getBarOption(theme, items, { unit: "%", isHorizontal: true, max: 100 });
  }, [topics]);

  return (
    <ChartCard title="영역별 정답률" description={`진한 막대는 ${WEAK_PERCENT}%보다 낮은 취약 영역이에요`}>
      {topics.length === 0 ? (
        <p className="py-6 text-sm text-textSecondary">시험 결과를 가져오면 취약 영역부터 보여요.</p>
      ) : (
        <AppChart
          label="영역별 정답률"
          height={topics.length * 32}
          getOption={getOption}
          rows={topics.map(({ name, correct, total, rate }) => [name, `${rate}% (${correct}/${total})`])}
        />
      )}
    </ChartCard>
  );
}

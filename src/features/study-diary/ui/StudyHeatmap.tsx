import { useLayoutEffect, useMemo, useRef } from "react";
import { addDaysToDateKey, parseDateKey } from "@/shared/lib/date";
import { AppChart, ChartCard } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { getLevel, getYearStart } from "../model/record";

/** 칸이 눈에 보이는 크기를 지키는 너비. 좁은 화면에서는 옆으로 밀어 본다 */
const CELL = 17;
const MIN_WIDTH = 53 * CELL + 30;

function formatDate(dateKey: string): string {
  const { month, day } = parseDateKey(dateKey);
  return `${month}월 ${day}일`;
}

/** 최근 1년 동안 공부한 날. 많이 한 날일수록 진하다 */
export function StudyHeatmap({ counts, todayKey }: { counts: ReadonlyMap<string, number>; todayKey: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const start = getYearStart(todayKey);

  const cells = useMemo(() => {
    const result: [string, number][] = [];
    for (let dateKey = start; dateKey <= todayKey; dateKey = addDaysToDateKey(dateKey, 1)) result.push([dateKey, counts.get(dateKey) ?? 0]);
    return result;
  }, [counts, start, todayKey]);
  const studiedDays = cells.filter(([, count]) => count > 0);

  const getOption = useMemo(
    () => (theme: ChartTheme) => ({
      calendar: {
        range: [start, todayKey],
        top: 22,
        left: 26,
        cellSize: CELL,
        splitLine: { show: false },
        itemStyle: { color: "transparent", borderWidth: 0 },
        yearLabel: { show: false },
        dayLabel: { firstDay: 1, nameMap: ["", "월", "", "수", "", "금", ""], color: theme.textMuted, fontSize: 11 },
        monthLabel: { nameMap: Array.from({ length: 12 }, (_, index) => `${index + 1}월`), color: theme.textMuted, fontSize: 11, align: "left" },
      },
      tooltip: {
        confine: true,
        backgroundColor: theme.surface,
        borderColor: theme.line,
        textStyle: { color: theme.text, fontSize: 13 },
        formatter: ({ value }: { value: [string, number] }) => `${formatDate(value[0])}<br/>${value[1] ? `공부 ${value[1]}개` : "쉰 날"}`,
      },
      series: [
        {
          type: "heatmap",
          coordinateSystem: "calendar",
          data: cells.map(([dateKey, count]) => ({
            value: [dateKey, count],
            itemStyle: {
              color: count ? theme.levels[getLevel(count) - 1] : theme.empty,
              // 바탕색 테두리로 칸 사이를 띄운다
              borderColor: theme.surface,
              borderWidth: 3,
              borderRadius: 5,
            },
          })),
        },
      ],
    }),
    [cells, start, todayKey],
  );

  // 최근 날짜가 오른쪽 끝에 있으므로 처음에 그쪽을 보여준다
  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
  }, []);

  return (
    <ChartCard
      title="공부한 날"
      description={
        <>
          최근 1년 동안 <span className="font-bold text-primary">{studiedDays.length}일</span> 공부했어요
        </>
      }
    >
      <div ref={scrollRef} tabIndex={0} role="group" aria-label="1년 달력, 옆으로 밀어 보기" className="overflow-x-auto -mx-5 px-5">
        <div style={{ width: MIN_WIDTH }}>
          <AppChart
            label="최근 1년 동안 공부한 날과 개수"
            height={7 * CELL + 26}
            getOption={getOption}
            rows={studiedDays.map(([dateKey, count]) => [formatDate(dateKey), `${count}개`])}
          />
        </div>
      </div>
    </ChartCard>
  );
}

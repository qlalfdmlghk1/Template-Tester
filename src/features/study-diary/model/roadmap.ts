import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { addDaysToDateKey, getWeek } from "@/shared/lib/date";
import { CODING_END } from "./codingPlan";
import { PLAN_START } from "./pace";
import { ORIGINAL_SCHEDULE } from "./routine";
import { getJsUnits } from "./weekCompare";

export type RoadmapStatus = "done" | "left" | "current" | "ahead" | "planned";

/** 지원 준비의 한 주 */
export interface RoadmapWeek {
  order: number;
  /** [월요일, 일요일] */
  range: [string, string];
  /** 그 주에 배우는 것. "dx dy, 구간 칠하기", "완전탐색" */
  topics: string[];
  unit: "단계" | "문제";
  done: number;
  total: number;
  status: RoadmapStatus;
  /** 지원을 시작하기로 한 날을 넘긴 주 */
  isOver: boolean;
}

interface RoadmapSource {
  todayKey: string;
  jsTest: JsTest | null;
  /** 코드트리에서 풀거나 정답을 본 문제 */
  solved: { url: string }[];
  skippedUrls: ReadonlySet<string>;
}

/** 처음 계획을 한 주씩 묶어, 무엇을 배우고 얼마나 했는지 */
export function getRoadmap({ todayKey, jsTest, solved, skippedUrls }: RoadmapSource): RoadmapWeek[] {
  const solvedUrls = new Set(solved.map(({ url }) => url));
  const jsUnits = getJsUnits(jsTest);
  const thisMonday = getWeek(todayKey)[0];
  const weeks: RoadmapWeek[] = [];

  for (let monday = PLAN_START; monday <= ORIGINAL_SCHEDULE.finishOn!; monday = addDaysToDateKey(monday, 7)) {
    const sunday = addDaysToDateKey(monday, 6);
    const isIn = (dateKey: string) => dateKey >= monday && dateKey <= sunday;
    const js = jsUnits.filter(({ plannedOn }) => isIn(plannedOn));
    const problems = [...ORIGINAL_SCHEDULE.byDate].flatMap(([dateKey, items]) => (isIn(dateKey) ? items : [])).filter(({ url }) => solvedUrls.has(url) || !skippedUrls.has(url));
    const total = js.length + problems.length;
    if (total === 0) continue;

    const done = js.filter(({ doneOn }) => doneOn).length + problems.filter(({ url }) => solvedUrls.has(url)).length;
    const getStatus = (): RoadmapStatus => {
      if (done >= total) return "done";
      if (monday === thisMonday) return "current";
      if (monday < thisMonday) return "left";
      return done > 0 ? "ahead" : "planned";
    };
    weeks.push({
      order: weeks.length + 1,
      range: [monday, sunday],
      topics: [...(js.length > 0 ? ["JS 기본 문법"] : []), ...new Set(problems.map(({ topic }) => topic))],
      unit: js.length > 0 ? "단계" : "문제",
      done,
      total,
      status: getStatus(),
      isOver: monday > CODING_END,
    });
  }
  return weeks;
}

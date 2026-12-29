import { getWeekday } from "@/shared/lib/date";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { getAnsweredCount, getJsStage, getNoteDays } from "@/entities/js-test/model/jsTest";
import type { JsTest } from "@/entities/js-test/model/js-test.type";
import { JS_PLAN } from "./pace";
import { ORIGINAL_SCHEDULE } from "./routine";
import type { StudyArea } from "./routine";

/** 이번 주에 할 것 하나를 얼마나 했는지 */
export interface WeekProgressItem {
  label: string;
  area: StudyArea;
  unit: "개" | "문제";
  done: number;
  total: number;
  /** 계획대로라면 오늘까지 해 둘 수 */
  target: number;
}

interface WeekProgressSource {
  /** 월요일부터 일요일까지 */
  week: string[];
  todayKey: string;
  jsTest: JsTest | null;
  /** 코드트리 문제마다 처음 푼 날 */
  progressDates: string[];
  answers: Pick<InterviewAnswer, "practicedOn">[];
  /** 이번 주에 읽을 면접 질문 */
  review: { reviewed: number; total: number };
}

const sum = (numbers: number[]) => numbers.reduce((total, number) => total + number, 0);

function getJsItem({ week, todayKey, jsTest }: WeekProgressSource): WeekProgressItem | null {
  const item = { area: "coding" as const, unit: "개" as const };
  const stage = getJsStage(jsTest);
  const planned = (kind: string) => [...JS_PLAN].filter(([dateKey, each]) => each === kind && dateKey <= todayKey).length;
  // 이번 주에 재시험까지 마쳤으면 다 한 것으로 남기고, 다음 주부터는 보이지 않는다
  if (stage === "done") {
    const last = jsTest?.log?.at(-1);
    const count = last?.stage === "retest" && last.dateKey >= week[0] ? getNoteDays(jsTest!).flat().length : 0;
    return count > 0 ? { ...item, label: "틀린 JS 문법", done: count, total: count, target: count } : null;
  }
  if (!jsTest || stage === "test") {
    const total = jsTest?.test.ids.length ?? 0;
    return total > 0 ? { ...item, label: "JS 문법 진단", unit: "문제", done: getAnsweredCount(jsTest!.test), total, target: total } : null;
  }
  const groups = getNoteDays(jsTest);
  const total = groups.flat().length;
  if (stage === "retest") {
    const done = jsTest.retest ? getAnsweredCount(jsTest.retest) : 0;
    return { ...item, label: "JS 문법 재시험", unit: "문제", done, total: jsTest.retest?.ids.length ?? total, target: planned("retest") > 0 ? total : 0 };
  }
  const done = groups.flat().filter((id) => jsTest.passedNotes.includes(id)).length;
  return { ...item, label: "틀린 JS 문법 외우기", done, total, target: sum(groups.slice(0, planned("note")).map((ids) => ids.length)) };
}

/** 이번 주에 하기로 한 양과 한 양. 할 것이 없는 분야는 뺀다 */
export function getWeekProgress(source: WeekProgressSource): WeekProgressItem[] {
  const { week, todayKey, progressDates, answers, review } = source;
  const planned = [...ORIGINAL_SCHEDULE.byDate].filter(([dateKey]) => week.includes(dateKey));
  const isSunday = getWeekday(todayKey) === 0;
  const isSaturday = getWeekday(todayKey) === 6;
  const practiceTotal = Math.min(4, answers.length);
  // 월요일부터 하루에 하나씩 읽는다
  const passedDays = week.filter((dateKey) => dateKey <= todayKey).length;

  const items: (WeekProgressItem | null)[] = [
    getJsItem(source),
    {
      label: "코드트리",
      area: "coding",
      unit: "문제",
      done: progressDates.filter((dateKey) => week.includes(dateKey)).length,
      total: sum(planned.map(([, problems]) => problems.length)),
      target: sum(planned.filter(([dateKey]) => dateKey <= todayKey).map(([, problems]) => problems.length)),
    },
    { label: "이동할 때 면접 질문 보기", area: "interview", unit: "개", done: review.reviewed, total: review.total, target: Math.min(passedDays, review.total) },
    {
      label: "면접 답변 연습 (주말)",
      area: "interview",
      unit: "개",
      done: answers.filter(({ practicedOn }) => practicedOn !== null && week.includes(practicedOn)).length,
      total: practiceTotal,
      target: isSunday ? practiceTotal : isSaturday ? Math.min(2, practiceTotal) : 0,
    },
  ];
  return items.filter((item): item is WeekProgressItem => item !== null && item.total > 0);
}

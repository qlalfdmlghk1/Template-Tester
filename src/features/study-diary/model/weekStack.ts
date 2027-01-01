import type { CommuteQuestion } from "./commute";
import type { DayPlan, StudyArea } from "./routine";

export interface StudyBlockItem {
  area: StudyArea | null;
  label: string;
  isDone: boolean;
}

export interface DayStack {
  dateKey: string;
  blocks: StudyBlockItem[];
  isComplete: boolean;
  isRest: boolean;
}

interface WeekStackSource {
  plans: DayPlan[];
  commuteQuestions: ReadonlyMap<string, CommuteQuestion[]>;
}

/** 요일마다 할 일을 하나에 한 블록으로 쌓는다. 이동할 때 볼 질문은 하루치가 한 블록이다 */
export function getWeekStacks({ plans, commuteQuestions }: WeekStackSource): DayStack[] {
  return plans.map(({ dateKey, status, tasks }) => {
    const commute = commuteQuestions.get(dateKey);
    const blocks: StudyBlockItem[] = [
      ...tasks.map(({ area, label }) => ({ area, label, isDone: status === "done" })),
      ...(commute ? [{ area: "interview" as const, label: "면접 질문 보기", isDone: commute.every(({ isDone }) => isDone) }] : []),
    ];
    // 무엇을 했는지 남지 않은 날도 공부한 날이면 하나를 쌓는다
    if (blocks.length === 0 && (status === "done" || status === "madeUp")) blocks.push({ area: null, label: "학습 완료", isDone: true });
    // 한 것부터 아래에 쌓는다
    blocks.sort((a, b) => Number(b.isDone) - Number(a.isDone));
    return { dateKey, blocks, isComplete: blocks.length > 0 && blocks.every(({ isDone }) => isDone), isRest: status === "missed" || status === "off" };
  });
}

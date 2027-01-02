import type { StudyStep } from "@/entities/study-day/model/study-day.type";
import { formatFrom } from "./carry";
import type { CommuteQuestion } from "./commute";
import { JS_PATH } from "./routine";
import type { StudyArea } from "./routine";
import type { TodayEntry } from "./useTodayPlan";
import type { CompareDay } from "./weekCompare";

/** 순서 하나가 어느 분야인지 */
export function getBoardArea({ label, path }: Pick<StudyStep, "label" | "path">): StudyArea | null {
  if (/^(AICE|모델링|틀린 전처리)/.test(label)) return "aice";
  if (path?.startsWith("/interview") || label.startsWith("면접")) return "interview";
  if (path?.startsWith("/theory") || label.startsWith("CS")) return "cs";
  if (path?.startsWith("https://") || path?.startsWith(JS_PATH) || path?.startsWith("/wrong-notes")) return "coding";
  return null;
}

export interface BoardDoneItem {
  label: string;
  area: StudyArea | null;
  note?: string;
  /** 직접 체크한 오늘 것만 되돌릴 수 있다 */
  onUndo?: () => void;
}

interface BoardDoneSource {
  entries: Pick<TodayEntry, "step" | "onToggle" | "isAuto">[];
  days: Pick<CompareDay, "dateKey" | "done">[];
  todayKey: string;
  commuteQuestions: ReadonlyMap<string, CommuteQuestion[]>;
}

function getLeadNote(lead: number | null): string | undefined {
  if (lead === null) return "추가로 했어요";
  if (lead === 0) return undefined;
  const days = Math.abs(lead) === 1 ? "하루" : `${Math.abs(lead)}일`;
  return lead > 0 ? `${days} 빨리` : `${days} 늦게`;
}

/** 이번 주에 한 것을 최근 날부터 모은다. 오늘 것은 할 일에 있던 이름 그대로 두고, 할 일에 없던 것만 더한다 */
export function getBoardDone({ entries, days, todayKey, commuteQuestions }: BoardDoneSource): { dateKey: string; items: BoardDoneItem[] }[] {
  const today = entries.filter(({ step }) => step.isDone).map(({ step, onToggle, isAuto }): BoardDoneItem & { area: StudyArea | null } => ({
    label: step.label,
    area: getBoardArea(step),
    note: step.from && step.from !== todayKey ? `${formatFrom(step.from, todayKey)} 계획` : undefined,
    onUndo: isAuto ? undefined : onToggle,
  }));
  const listed = new Set(today.map(({ area }) => area));

  return days
    .filter(({ dateKey }) => dateKey <= todayKey)
    .map(({ dateKey, done }) => {
      const isToday = dateKey === todayKey;
      const read = commuteQuestions.get(dateKey)?.filter((item) => item.isDone).length ?? 0;
      return {
        dateKey,
        items: [
          ...(isToday ? today : []),
          ...done.filter(({ area }) => !isToday || !listed.has(area)).map(({ label, area, lead }) => ({ label, area, note: getLeadNote(lead) })),
          ...(read > 0 ? [{ label: `면접 질문 ${read}개 읽기`, area: "interview" as const }] : []),
        ],
      };
    })
    .filter(({ items }) => items.length > 0)
    .reverse();
}

import { Link } from "react-router-dom";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { StudyStep } from "@/entities/study-day/model/study-day.type";
import { formatFrom, getStepGroup, isCarried } from "../model/carry";
import type { StepGroup } from "../model/carry";

interface StepListProps {
  steps: StudyStep[];
  todayKey: string;
  onToggle: (index: number) => void;
  /** 넘기면 밀린 학습을 목록에서 뺄 수 있다 */
  onDrop?: (index: number) => void;
  /** 공부 중이면 아직 안 한 첫 순서를 도드라지게 한다 */
  isRunning?: boolean;
  /** 이 공부를 마치고 이어서 할 것 */
  next?: Pick<StudyStep, "label" | "minutes">;
}

const rowClass = "flex items-center gap-3 min-h-[48px] px-3 rounded-sm text-base";
const boxClass = "flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2 border-hero-ink";

const GROUPS: { id: StepGroup; title: string; note?: string }[] = [
  { id: "late", title: "밀린 학습" },
  { id: "today", title: "오늘의 학습" },
  { id: "early", title: "선행 학습", note: "안 해도 괜찮아요" },
];

const isExternal = (path: string) => path.startsWith("https://");

/** 앱 안의 화면은 그대로, 코드트리는 새 탭으로 연다 */
function OpenLink({ path, label, className }: { path: string; label: string; className: string }) {
  const linkClass = cn("underline underline-offset-4", className);
  return isExternal(path) ? (
    <a href={path} target="_blank" rel="noreferrer" className={linkClass}>
      {label}
    </a>
  ) : (
    <Link to={path} className={linkClass}>
      {label}
    </Link>
  );
}

interface StepRowProps {
  step: StudyStep;
  todayKey: string;
  isCurrent: boolean;
  onToggle: () => void;
  onDrop?: () => void;
}

function StepRow({ step, todayKey, isCurrent, onToggle, onDrop }: StepRowProps) {
  const from = step.from && step.from !== todayKey ? `${formatFrom(step.from, todayKey)} 계획` : null;
  return (
    <li className={cn("rounded-sm", isCurrent && "bg-white text-text")}>
      <div className={rowClass}>
        <button
          type="button"
          role="checkbox"
          aria-checked={Boolean(step.isDone)}
          aria-label={[step.label, from, `${step.minutes}분`].filter(Boolean).join(", ")}
          onClick={onToggle}
          className="flex flex-1 items-center gap-3 min-w-0 min-h-[48px] text-left"
        >
          <span className={cn(boxClass, isCurrent && "border-primary", step.isDone && "bg-hero-ink text-hero")}>{step.isDone && <AppIcon name="check" size={16} />}</span>
          <span className="flex-1 min-w-0 py-2">
            <span className={cn(isCurrent ? "font-bold" : "font-semibold", step.isDone && "font-normal line-through")}>{step.label}</span>
            {from && <span className="block text-sm">{from}</span>}
          </span>
          <span className="shrink-0 text-sm tabular-nums">{step.minutes}분</span>
        </button>
        {step.path && !step.isDone && <OpenLink path={step.path} label="열기" className="shrink-0 py-3 text-sm font-bold" />}
        {onDrop && !step.isDone && (
          <button type="button" aria-label={`${step.label} 빼기`} onClick={onDrop} className="shrink-0 py-3 text-sm underline underline-offset-4">
            빼기
          </button>
        )}
      </div>
      {step.guide && !step.isDone && (
        <div className="pb-3 pl-12 pr-3 text-sm">
          {step.hint && <p className="font-semibold">답에 넣을 것: {step.hint}</p>}
          <ol className={cn("mt-1", step.guide.length > 1 && "pl-4 list-decimal")}>
            {step.guide.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          {step.links?.map(({ label, path }) => (
            <OpenLink key={path} path={path} label={label} className="block w-fit mt-1 py-1 font-semibold" />
          ))}
        </div>
      )}
    </li>
  );
}

/** 학습 순서를 하나씩 체크한다. 밀린 것이나 미리 하는 것이 섞이면 칸을 나눈다. 오늘의 학습 카드 안에서만 쓴다 */
export function StepList({ steps, todayKey, onToggle, onDrop, isRunning = false, next }: StepListProps) {
  const current = isRunning ? steps.findIndex((step) => !step.isDone) : -1;
  const rows = steps.map((step, index) => ({ step, index, group: getStepGroup(step, todayKey) }));
  const groups = GROUPS.map((group) => ({ ...group, rows: rows.filter((row) => row.group === group.id) })).filter((group) => group.rows.length > 0);
  const hasTitle = groups.some(({ id }) => id !== "today");

  return (
    <>
      {groups.map(({ id, title, note, rows: items }, order) => (
        <div key={id} className="mt-4">
          {hasTitle && (
            <h3 className="flex items-baseline gap-2 mb-1.5 text-base font-bold">
              {title}
              <span className="text-sm font-semibold tabular-nums">
                {items.filter(({ step }) => step.isDone).length}/{items.length}
              </span>
              {note && <span className="text-sm font-normal">{note}</span>}
            </h3>
          )}
          <div className={cn("p-1.5 rounded-md", id === "early" ? "border-2 border-dashed border-hero-ink" : "bg-hero-soft", id === "late" && "ring-2 ring-hero-ink")}>
            <ul className="list-none">
              {items.map(({ step, index }) => (
                <StepRow
                  key={`${step.from}-${step.label}`}
                  step={step}
                  todayKey={todayKey}
                  isCurrent={index === current}
                  onToggle={() => onToggle(index)}
                  onDrop={id === "late" && onDrop && isCarried(step) ? () => onDrop(index) : undefined}
                />
              ))}
            </ul>
            {next && order === groups.length - 1 && (
              <p className={cn(rowClass, "mt-1.5 rounded-none border-t border-hero")}>
                <span aria-hidden="true" className={cn(boxClass, "border-dashed opacity-60")} />
                <span className="flex-1 min-w-0 py-2">이어서 {next.label}</span>
                <span className="shrink-0 text-sm tabular-nums">{next.minutes}분</span>
              </p>
            )}
          </div>
        </div>
      ))}
    </>
  );
}

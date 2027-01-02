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
  /** 지금 진행 중인 것인지. 도드라지게 보인다 */
  isDoing: (step: StudyStep) => boolean;
  /** 진행 중으로 바꾸거나 되돌린다 */
  onDoing: (step: StudyStep | null) => void;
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
export function OpenLink({ path, label, className, onClick }: { path: string; label: string; className?: string; onClick?: () => void }) {
  const linkClass = cn("underline underline-offset-4", className);
  return isExternal(path) ? (
    <a href={path} target="_blank" rel="noreferrer" onClick={onClick} className={linkClass}>
      {label}
    </a>
  ) : (
    <Link to={path} onClick={onClick} className={linkClass}>
      {label}
    </Link>
  );
}

interface StepRowProps {
  step: StudyStep;
  todayKey: string;
  isDoing: boolean;
  onDoing: (isDoing: boolean) => void;
  onToggle: () => void;
  onDrop?: () => void;
}

function StepRow({ step, todayKey, isDoing, onDoing, onToggle, onDrop }: StepRowProps) {
  const from = step.from && step.from !== todayKey ? `${formatFrom(step.from, todayKey)} 계획` : null;
  return (
    <li className={cn("rounded-sm", isDoing && "bg-white text-text")}>
      <div className={cn(rowClass, "flex-wrap sm:flex-nowrap gap-y-0")}>
        <button
          type="button"
          role="checkbox"
          aria-checked={Boolean(step.isDone)}
          aria-label={[step.label, from, `${step.minutes}분`].filter(Boolean).join(", ")}
          onClick={onToggle}
          className="flex basis-full sm:flex-1 items-center gap-3 min-w-0 min-h-[48px] text-left"
        >
          <span className={cn(boxClass, isDoing && "border-primary", step.isDone && "bg-hero-ink text-hero")}>{step.isDone && <AppIcon name="check" size={16} />}</span>
          <span className="flex-1 min-w-0 py-2">
            <span className={cn(isDoing ? "font-bold" : "font-semibold", step.isDone && "font-normal line-through")}>{step.label}</span>
            <span className="block text-sm tabular-nums">{[from, `${step.minutes}분`].filter(Boolean).join(", ")}</span>
          </span>
        </button>
        {/* 좁은 화면에서는 버튼을 이름 아래 줄에 둔다 */}
        {!step.isDone && (
          <button
            type="button"
            aria-pressed={isDoing}
            aria-label={`${step.label} 진행 중`}
            onClick={() => onDoing(!isDoing)}
            className={cn("shrink-0 min-h-[36px] ml-9 sm:ml-0 px-2.5 text-sm font-semibold whitespace-nowrap rounded-sm border", isDoing ? "border-primary bg-primary text-surface" : "border-hero-ink")}
          >
            진행 중
          </button>
        )}
        {step.path && !step.isDone && <OpenLink path={step.path} label="열기" className="shrink-0 py-3 text-sm font-bold" onClick={() => !isDoing && onDoing(true)} />}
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

/** 학습 순서를 하나씩 체크한다. 밀린 학습, 오늘의 학습, 선행 학습으로 칸을 나눈다. 오늘의 학습 카드 안에서만 쓴다 */
export function StepList({ steps, todayKey, onToggle, onDrop, isDoing, onDoing, next }: StepListProps) {
  const rows = steps.map((step, index) => ({ step, index, group: getStepGroup(step, todayKey) }));
  const groups = GROUPS.map((group) => ({ ...group, rows: rows.filter((row) => row.group === group.id) })).filter((group) => group.rows.length > 0);

  return (
    <>
      {groups.map(({ id, title, note, rows: items }, order) => (
        <div key={id} className="mt-4">
          <h3 className="flex items-baseline gap-2 mb-1.5 text-base font-bold">
            {title}
            <span className="text-sm font-semibold tabular-nums">
              {items.filter(({ step }) => step.isDone).length}/{items.length}
            </span>
            {note && <span className="text-sm font-normal">{note}</span>}
          </h3>
          <div className={cn("p-1.5 rounded-md", id === "early" ? "border-2 border-dashed border-hero-ink" : "bg-hero-soft", id === "late" && "ring-2 ring-hero-ink")}>
            <ul className="list-none">
              {items.map(({ step, index }) => (
                <StepRow
                  key={`${step.from}-${step.label}`}
                  step={step}
                  todayKey={todayKey}
                  isDoing={isDoing(step)}
                  onDoing={(next) => onDoing(next ? step : null)}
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

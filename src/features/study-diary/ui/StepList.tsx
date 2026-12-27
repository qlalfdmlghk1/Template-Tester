import { Link } from "react-router-dom";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { StudyStep } from "@/entities/study-day/model/study-day.type";

interface StepListProps {
  steps: StudyStep[];
  onToggle: (index: number) => void;
  /** 공부 중이면 아직 안 한 첫 순서를 도드라지게 한다 */
  isRunning?: boolean;
  /** 이 공부를 마치고 이어서 할 것 */
  next?: Pick<StudyStep, "label" | "minutes">;
}

const rowClass = "flex items-center gap-3 min-h-[48px] px-3 rounded-sm text-base";
const boxClass = "flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2 border-hero-ink";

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

/** 공부 한 번의 순서를 하나씩 체크한다. 오늘 할 일 카드 안에서만 쓴다 */
export function StepList({ steps, onToggle, isRunning = false, next }: StepListProps) {
  const current = isRunning ? steps.findIndex((step) => !step.isDone) : -1;

  return (
    <div className="mt-4 p-1.5 rounded-md bg-hero-soft">
      <ul className="list-none">
        {steps.map((step, index) => {
          const isCurrent = index === current;
          return (
            <li key={step.label} className={cn("rounded-sm", isCurrent && "bg-white text-text")}>
              <div className={rowClass}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={Boolean(step.isDone)}
                  aria-label={`${step.label}, ${step.minutes}분`}
                  onClick={() => onToggle(index)}
                  className="flex flex-1 items-center gap-3 min-w-0 min-h-[48px] text-left"
                >
                  <span className={cn(boxClass, isCurrent && "border-primary", step.isDone && "bg-hero-ink text-hero")}>
                    {step.isDone && <AppIcon name="check" size={16} />}
                  </span>
                  <span className={cn("flex-1 min-w-0 py-2", isCurrent ? "font-bold" : "font-semibold", step.isDone && "font-normal line-through")}>{step.label}</span>
                  <span className="shrink-0 text-sm tabular-nums">{step.minutes}분</span>
                </button>
                {step.path && !step.isDone && (isExternal(step.path) || isRunning) && <OpenLink path={step.path} label="열기" className="shrink-0 py-3 text-sm font-bold" />}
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
        })}
      </ul>
      {next && (
        <p className={cn(rowClass, "mt-1.5 rounded-none border-t border-hero")}>
          <span aria-hidden="true" className={cn(boxClass, "border-dashed opacity-60")} />
          <span className="flex-1 min-w-0 py-2">이어서 {next.label}</span>
          <span className="shrink-0 text-sm tabular-nums">{next.minutes}분</span>
        </p>
      )}
    </div>
  );
}

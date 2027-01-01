import { cn } from "@/shared/lib/cn";

interface VersionPickerProps {
  versions: string[];
  value: string | null;
  /** 고치는 중에는 바꾸지 못한다 */
  disabled?: boolean;
  onChange: (name: string) => void;
}

/** 회사마다 다른 답변 중 볼 것을 고른다. 나누지 않은 질문에는 보이지 않는다 */
export function VersionPicker({ versions, value, disabled = false, onChange }: VersionPickerProps) {
  if (versions.length === 0) return null;
  return (
    <div role="group" aria-label="어느 기업 답변을 볼까요?" className="flex flex-wrap gap-1.5">
      {versions.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === value}
          disabled={disabled && name !== value}
          onClick={() => onChange(name)}
          className={cn(
            "relative min-h-9 px-3 py-1 text-sm text-left rounded-full border transition-colors disabled:opacity-50 before:absolute before:-inset-y-1 before:inset-x-0",
            name === value ? "border-transparent bg-brand-soft text-brand-ink font-semibold" : "border-border text-textSecondary hover:text-text",
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

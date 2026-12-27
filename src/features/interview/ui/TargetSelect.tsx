import { AppSelect } from "@/shared/ui/atoms/AppSelect";

interface TargetSelectProps {
  targets: string[];
  value: string | null;
  onChange: (target: string | null) => void;
}

/** 준비하는 회사를 고르면 답변마다 그 회사 버전이 먼저 나온다 */
export function TargetSelect({ targets, value, onChange }: TargetSelectProps) {
  if (targets.length === 0) return null;
  const options = [{ value: "", label: "정하지 않음" }, ...targets.map((name) => ({ value: name, label: name }))];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-4">
      <span id="interview-target" className="text-base font-semibold text-text">
        준비하는 회사
      </span>
      <div className="w-full sm:w-64">
        <AppSelect ariaLabelledby="interview-target" options={options} value={value ?? ""} onChange={(next) => onChange(String(next) || null)} />
      </div>
    </div>
  );
}

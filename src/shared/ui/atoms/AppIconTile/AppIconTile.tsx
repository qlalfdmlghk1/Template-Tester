import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";

interface AppIconTileProps {
  /** heroicons 이름 (예: "document-text") */
  name: string;
  tone?: "brand" | "danger";
  className?: string;
}

/** 빈 화면·안내 화면 위에 놓는 아이콘 타일 — 메인 색의 연한 바탕을 쓴다 */
export default function AppIconTile({ name, tone = "brand", className }: AppIconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center justify-center w-14 h-14 rounded-lg",
        tone === "danger" ? "bg-red-50 text-error" : "bg-brand-soft text-brand-ink",
        className,
      )}
    >
      <AppIcon name={name} size={28} />
    </span>
  );
}

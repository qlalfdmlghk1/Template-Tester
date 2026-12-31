import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";

interface RepoStatusProps {
  isSyncing: boolean;
  /** 보내지 못한 답변이나 오류가 있는지 */
  hasProblem: boolean;
  /** 마지막으로 레포에서 가져온 때 */
  pulledAt: Date | null;
  onSync: () => void;
  onOpenSettings: () => void;
}

const formatTime = (date: Date) => date.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

const iconButton =
  "flex items-center justify-center w-11 h-11 rounded-md text-textSecondary hover:bg-gray-100 hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default";

/** GitHub 레포와 맞춰져 있는지, 언제 가져왔는지를 한자리에서 보여준다 */
export function RepoStatus({ isSyncing, hasProblem, pulledAt, onSync, onOpenSettings }: RepoStatusProps) {
  return (
    <div className="flex items-center pl-3.5 pr-1 bg-surface rounded-md shadow-card">
      <span aria-hidden="true" className={cn("shrink-0 w-2.5 h-2.5 mr-2.5 rounded-full", hasProblem ? "bg-yellow-400" : "bg-green-400")} />
      <p role="status" className="mr-1.5 text-sm leading-tight whitespace-nowrap">
        <span className="block font-bold text-text">GitHub</span>
        <span className="text-textSecondary tabular-nums">{isSyncing ? "가져오는 중" : hasProblem ? "확인 필요" : pulledAt ? formatTime(pulledAt) : "연결됨"}</span>
      </p>
      <button type="button" aria-label="GitHub에서 다시 가져오기" title="다시 가져오기" disabled={isSyncing} onClick={onSync} className={iconButton}>
        <AppIcon name="arrow-path" size={18} className={cn(isSyncing && "motion-safe:animate-spin")} />
      </button>
      <button type="button" aria-label="레포 연결 설정" title="연결 설정" onClick={onOpenSettings} className={iconButton}>
        <AppIcon name="cog-6-tooth" size={18} />
      </button>
    </div>
  );
}

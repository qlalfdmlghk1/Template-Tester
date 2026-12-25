import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import SyncHelp from "../SyncHelp/SyncHelp";
import type { SyncedRepo } from "@/entities/solve-log/model/solve-log.type";
import type { SyncResult } from "../../model/useCalendarSync";

interface SyncRepoSettingProps {
  repos: SyncedRepo[];
  /** 설정을 아직 읽는 중 — 연동된 사용자에게 입력 폼이 깜빡이는 것을 막는다 */
  isLoading: boolean;
  isSyncing: boolean;
  error: string | null;
  lastResult: SyncResult | null;
  onConnect: (input: string) => Promise<boolean>;
  onResync: (full?: boolean) => Promise<boolean>;
  onDisconnect: (repo: SyncedRepo) => Promise<void>;
}

export default function SyncRepoSetting({
  repos,
  isLoading,
  isSyncing,
  error,
  lastResult,
  onConnect,
  onResync,
  onDisconnect,
}: SyncRepoSettingProps) {
  const [input, setInput] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const isConnected = repos.length > 0;

  const connect = async () => {
    if (await onConnect(input)) {
      setInput("");
      setIsAdding(false);
    }
  };

  const handleDisconnect = (repo: SyncedRepo) => {
    if (window.confirm(`${repo.owner}/${repo.repo} 연동을 해제할까요? 이미 저장된 기록은 그대로 남아요.`)) {
      onDisconnect(repo);
    }
  };

  return (
    <section className="bg-surface rounded-lg shadow-card p-4 sm:p-5">
      {isLoading ? (
        // 설정을 읽기 전에는 미연동으로 보이므로, 이미 연동한 사용자에게도
        // 입력 폼이 잠깐 떴다 사라진다. 그 깜빡임을 막는다.
        <p className="text-sm text-textSecondary m-0">연동 정보를 불러오는 중...</p>
      ) : (
        <div className="space-y-4">
          {isConnected && (
            <>
              <ul className="flex flex-col divide-y divide-border list-none p-0 m-0">
                {repos.map((repo) => (
                  <li key={`${repo.owner}/${repo.repo}`} className="flex items-center justify-between gap-3 py-2 first:pt-0">
                    <div className="min-w-0">
                      <a
                        href={`https://github.com/${repo.owner}/${repo.repo}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-sm font-medium text-text hover:text-primary transition-colors"
                      >
                        {repo.owner}/{repo.repo}
                      </a>
                      <p className="text-xs text-textSecondary mt-1 m-0">
                        마지막 동기화 {repo.lastSyncedAt ? repo.lastSyncedAt.toLocaleString("ko-KR") : "기록 없음"}
                      </p>
                    </div>
                    <AppButton
                      variant="ghost"
                      color="gray"
                      size="sm"
                      className="shrink-0"
                      aria-label={`${repo.owner}/${repo.repo} 해제`}
                      onClick={() => handleDisconnect(repo)}
                      disabled={isSyncing}
                    >
                      해제
                    </AppButton>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-2">
                <AppButton variant="solid" size="sm" onClick={() => onResync()} loading={isSyncing}>
                  동기화
                </AppButton>
                <AppButton variant="outline" color="gray" size="sm" onClick={() => setIsAdding((prev) => !prev)} disabled={isSyncing}>
                  {isAdding ? "닫기" : "저장소 추가"}
                </AppButton>
                <AppButton
                  variant="ghost"
                  color="gray"
                  size="sm"
                  onClick={() => onResync(true)}
                  disabled={isSyncing}
                  title="전체 히스토리를 다시 훑어요. 기록이 어긋났을 때 사용하세요."
                >
                  전체 다시 읽기
                </AppButton>
              </div>
            </>
          )}

          {(!isConnected || isAdding) && (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-text m-0 mb-1">GitHub 저장소 연동</h3>
                <p className="text-xs text-textSecondary m-0">
                  코드트리나 BaekjoonHub가 풀이를 올리는 <strong>공개 저장소</strong> 주소를 붙여 넣으세요. 커밋 기록을 읽어 달력을 채워요. 로그인·토큰은 필요하지 않아요.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <AppTextInput
                  type="text"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="https://github.com/…"
                  aria-label="GitHub 저장소 경로"
                  size="md"
                  // flex-wrap 행에서 버튼과 한 줄에 놓이도록 래퍼 기본 w-full을 풀고 남는 폭만 차지
                  className="flex-1 min-w-0 w-auto"
                  onKeyDown={(event) => {
                    // 백필이 길어 반응이 없어 보이면 Enter를 연타하게 된다.
                    // 버튼은 loading으로 잠기지만 Enter는 따로 막아야 중복 실행이 없다.
                    if (event.key === "Enter" && !isSyncing && input.trim()) {
                      connect();
                    }
                  }}
                />
                <AppButton
                  variant="solid"
                  size="md"
                  onClick={connect}
                  disabled={input.trim().length === 0}
                  loading={isSyncing}
                >
                  연동하고 불러오기
                </AppButton>
              </div>
            </div>
          )}
        </div>
      )}

      {isSyncing && (
        <p className="text-xs text-textSecondary mt-3 m-0">
          커밋을 읽어오는 중이에요. 첫 연동은 전체 히스토리를 훑어 조금 걸릴 수 있어요.
        </p>
      )}

      {error && (
        <p className="text-xs text-error mt-3 m-0" role="alert">
          {error}
        </p>
      )}

      {!error && !isSyncing && lastResult && (
        <p className="text-xs text-textSecondary mt-3 m-0">
          {lastResult.scanned > 0 && lastResult.saved === 0
            ? `커밋 ${lastResult.scanned}개를 확인했지만 읽을 수 있는 풀이가 없었어요.`
            : `커밋 ${lastResult.scanned}개를 확인해 풀이 기록 ${lastResult.saved}건을 반영했어요.`}
          {lastResult.truncated && (
            <>
              {" "}
              <span className="text-warning">
                커밋이 너무 많아 오래된 이력 일부는 읽지 못했어요.
              </span>
            </>
          )}
        </p>
      )}

      {/*
        연동 후에도 "이건 왜 안 잡히지?" 질문이 남으므로 두 상태 모두에서 열어둔다.
        음수 마진으로 카드 패딩을 상쇄해 구분선을 카드 폭 끝까지 빼고, 위아래 여백을
        py-3 으로 같게 맞춘다. 카드 하단 패딩(16/20px)을 그대로 두면 아래쪽만 넓어
        줄이 떠 보인다.
      */}
      <div className="mt-4 -mx-4 sm:-mx-5 -mb-4 sm:-mb-5 px-4 sm:px-5 py-3 border-t border-border">
        <SyncHelp />
      </div>
    </section>
  );
}

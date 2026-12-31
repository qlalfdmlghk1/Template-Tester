import { useState } from "react";
import type { FormEvent } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import { AppModal } from "@/shared/ui/molecules/AppModal";
import type { AnswerRepo } from "@/entities/interview-answer/api/answerRepo.api";
import { getSyncError } from "@/entities/interview-answer/model/useAnswerRepo";
import { parseRepoPath } from "@/entities/solve-log/api/calendarSettings.api";

interface AnswerRepoDialogProps {
  repo: AnswerRepo | null;
  onClose: () => void;
  onConnect: (repo: AnswerRepo) => Promise<void>;
  onDisconnect: () => Promise<void>;
}

const FORM_ID = "answer-repo-form";
const TOKEN_URL = "https://github.com/settings/personal-access-tokens/new";

/** 면접 답변이 있는 비공개 레포를 내 계정과 잇는다 */
export function AnswerRepoDialog({ repo, onClose, onConnect, onDisconnect }: AnswerRepoDialogProps) {
  const [path, setPath] = useState(repo ? `${repo.owner}/${repo.repo}` : "");
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const target = parseRepoPath(path);
    if (!target) {
      setError("레포는 ‘아이디/레포 이름’으로 적어 주세요.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onConnect({ ...target, token: token.trim() });
    } catch (cause) {
      setError(getSyncError(cause));
      setIsSaving(false);
    }
  };

  const handleDisconnect = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await onDisconnect();
    } catch (cause) {
      setError(getSyncError(cause));
      setIsSaving(false);
    }
  };

  return (
    <AppModal
      onClose={onClose}
      busy={isSaving}
      title="GitHub 레포 연결"
      description="면접 답변을 비공개 레포에서 읽고, 고치면 그 레포에 저장해요."
      formId={FORM_ID}
      onSubmit={handleSubmit}
      footer={
        <>
          {repo && (
            <AppButton variant="ghost" color="gray" size="sm" className="mr-auto" onClick={handleDisconnect} disabled={isSaving}>
              연결 끊기
            </AppButton>
          )}
          <AppButton variant="outline" color="gray" size="sm" onClick={onClose} disabled={isSaving}>
            취소
          </AppButton>
          <AppButton size="sm" type="submit" form={FORM_ID} disabled={!path.trim() || !token.trim()} loading={isSaving}>
            연결
          </AppButton>
        </>
      }
    >
      <AppTextInput label="레포" value={path} onChange={(event) => setPath(event.target.value)} placeholder="아이디/interview-notes" autoCapitalize="none" autoCorrect="off" />
      <AppTextInput
        label="GitHub 열쇠 (토큰)"
        type="password"
        autoComplete="off"
        value={token}
        onChange={(event) => setToken(event.target.value)}
        placeholder="github_pat_..."
        helperText="내 계정에 저장돼요. 다른 기기에서도 바로 쓸 수 있어요."
      />
      <div className="p-4 text-sm leading-relaxed rounded-md bg-brand-soft text-text">
        <p className="font-semibold text-brand-ink">열쇠 만드는 법</p>
        <ol className="mt-1 pl-4 list-decimal">
          <li>
            <a href={TOKEN_URL} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">
              GitHub 열쇠 만들기
            </a>
            를 열어요.
          </li>
          <li>Repository access에서 Only select repositories를 누르고 이 레포만 골라요.</li>
          <li>Permissions에서 Contents를 Read and write로 바꿔요.</li>
          <li>만든 열쇠를 복사해 위에 붙여 넣어요.</li>
        </ol>
        <p className="mt-3">
          전에 만든 열쇠가 있으면{" "}
          <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">
            열쇠 목록
          </a>
          에서 골라 Regenerate token을 눌러요. 권한은 그대로 두고 새 열쇠만 받아요.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </AppModal>
  );
}

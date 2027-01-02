import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";
import { AnswerTags } from "./AnswerTags";
import { AnswerText } from "./AnswerText";
import { VersionPicker } from "./VersionPicker";
import type { VersionActions } from "./versionActions";

interface AnswerPanelProps {
  item: AnswerView;
  versionActions: VersionActions;
  /** 고치는 중인 글. 다른 질문을 보고 와도 남도록 부모가 갖는다 */
  draft: string | null;
  onDraftChange: (draft: string | null) => void;
  onSave: (answer: string) => Promise<void>;
  /** 질문을 함께 보여준다. 줄을 펼친 자리라면 이미 보이니 끈다 */
  showsQuestion?: boolean;
  /** 넘기면 "확인 완료"가 보인다. 고치기만 해서는 본 것으로 치지 않고, 잘못 눌렀으면 되돌린다 */
  onReview?: (isRead: boolean) => void;
  isReviewed?: boolean;
}

/** 답변 하나를 읽고 그 자리에서 고친다 */
export function AnswerPanel({ item, versionActions, draft, onDraftChange, onSave, showsQuestion = false, onReview, isReviewed = false }: AnswerPanelProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [showsPrevious, setShowsPrevious] = useState(false);
  const isEditing = draft !== null;

  const save = async () => {
    if (draft === null) return;
    setIsSaving(true);
    try {
      await onSave(draft);
      onDraftChange(null);
    } catch {
      // 실패 안내는 화면이 띄운다. 적던 글은 그대로 둔다
    } finally {
      setIsSaving(false);
    }
  };

  const editButton = !isEditing && (
    <AppButton size={showsQuestion ? "md" : "sm"} variant="outline" className="shrink-0" onClick={() => onDraftChange(item.answer)}>
      {item.answer ? "수정" : "답변 작성"}
    </AppButton>
  );

  return (
    <>
      {showsQuestion && (
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="min-w-0">
            <h3 className="mb-2 text-xl font-bold leading-snug tracking-tight text-text">{item.question}</h3>
            <AnswerTags item={item} />
          </div>
          {editButton}
        </div>
      )}
      {item.versions.length > 0 && (
        <div className="mb-4">
          <VersionPicker versions={item.versions} value={item.version} disabled={isEditing} onChange={(name) => versionActions.onPick(item, name)} />
        </div>
      )}
      <AnswerText item={item} draft={draft} onDraftChange={onDraftChange} onHighlight={versionActions.onHighlight} action={!showsQuestion && editButton} />
      {isEditing ? (
        <ActionBar hasDivider className="mt-5">
          <AppButton variant="outline" disabled={isSaving} onClick={() => onDraftChange(null)}>
            취소
          </AppButton>
          <AppButton loading={isSaving} disabled={!draft.trim()} onClick={save}>
            저장
          </AppButton>
        </ActionBar>
      ) : (
        <>
          <div className="mt-4 text-sm leading-relaxed text-textSecondary">
            {item.previousAnswer && (
              <AppButton size="sm" variant="ghost" color="gray" className="-ml-3" aria-expanded={showsPrevious} onClick={() => setShowsPrevious((prev) => !prev)}>
                {showsPrevious ? "이전 답변 접기" : "이전 답변 보기"}
              </AppButton>
            )}
            <AppButton size="sm" variant="ghost" color="gray" className={item.previousAnswer ? undefined : "-ml-3"} onClick={() => versionActions.onAdd(item)}>
              기업별 답변 추가
            </AppButton>
            {item.previousAnswer && showsPrevious && <p className="mt-1 whitespace-pre-line">{item.previousAnswer}</p>}
          </div>
          {onReview && (
            <ActionBar hasDivider className="mt-5">
              {isReviewed ? (
                <AppButton variant="outline" color="gray" onClick={() => onReview(false)}>
                  확인 취소
                </AppButton>
              ) : (
                <AppButton onClick={() => onReview(true)}>확인 완료</AppButton>
              )}
            </ActionBar>
          )}
        </>
      )}
    </>
  );
}

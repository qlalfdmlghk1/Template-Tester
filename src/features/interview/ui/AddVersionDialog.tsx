import { useState } from "react";
import type { FormEvent } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import { AppModal } from "@/shared/ui/molecules/AppModal";
import { COMMON_VERSION, toVersionName } from "@/entities/interview-answer/model/answerVersion";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";

interface AddVersionDialogProps {
  item: AnswerView;
  onClose: () => void;
  onAdd: (name: string, text: string) => Promise<void>;
}

const FORM_ID = "add-version-form";

/** 보고 있던 답변을 복사해 다른 회사에 맞춘 답변을 더한다 */
export function AddVersionDialog({ item, onClose, onAdd }: AddVersionDialogProps) {
  const [company, setCompany] = useState("");
  const [job, setJob] = useState("");
  const [text, setText] = useState(item.answer);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const name = toVersionName(company, job);
    if (item.versions.includes(name) || name === COMMON_VERSION) {
      setError("이미 있는 이름이에요. 다른 이름을 적어 주세요.");
      return;
    }
    setIsSaving(true);
    try {
      await onAdd(name, text);
    } catch {
      // 실패 안내는 화면이 띄운다. 적던 글은 그대로 둔다
      setIsSaving(false);
    }
  };

  return (
    <AppModal
      onClose={onClose}
      busy={isSaving}
      closeOnOverlay={false}
      title="다른 회사 답변 더하기"
      description={item.question}
      formId={FORM_ID}
      onSubmit={handleSubmit}
      footer={
        <>
          <AppButton variant="outline" color="gray" onClick={onClose} disabled={isSaving}>
            취소
          </AppButton>
          <AppButton type="submit" form={FORM_ID} disabled={!company.trim() || !text.trim()} loading={isSaving}>
            저장
          </AppButton>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <AppTextInput
          label="회사"
          value={company}
          maxLength={30}
          error={error ?? undefined}
          onChange={(event) => {
            setCompany(event.target.value);
            setError(null);
          }}
        />
        <AppTextInput label="직무 (없어도 돼요)" value={job} maxLength={20} placeholder="개발, 기획" onChange={(event) => setJob(event.target.value)} />
      </div>
      <div>
        <p className="mb-1.5 text-sm text-textSecondary">{item.answer ? "보던 답변을 복사했어요. 이 회사에 맞게 고쳐 주세요." : "이 회사에서 할 답변을 적어 주세요."}</p>
        <AppTextarea aria-label="답변" value={text} rows={8} autoResize maxRows={16} onChange={(event) => setText(event.target.value)} />
      </div>
    </AppModal>
  );
}

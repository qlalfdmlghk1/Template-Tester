import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { AppModal } from "@/shared/ui/molecules/AppModal";
import { parseExamImport, ExamImportError } from "@/entities/exam-note/model/examImport";
import type { ExamImport } from "@/entities/exam-note/model/exam-note.type";

interface ExamImportDialogProps {
  onClose: () => void;
  onImport: (exam: ExamImport) => Promise<void>;
}

function readExam(text: string): { exam?: ExamImport; error?: string } {
  if (!text.trim()) return {};
  try {
    return { exam: parseExamImport(text) };
  } catch (error) {
    return { error: error instanceof ExamImportError ? error.message : "시험 결과를 읽지 못했어요." };
  }
}

/** 시험지에서 복사한 결과를 붙여 넣는 창. 저장 전에 무엇이 담기는지 보여준다 */
export function ExamImportDialog({ onClose, onImport }: ExamImportDialogProps) {
  const [text, setText] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { exam, error } = readExam(text);
  const wrongCount = exam?.questions.filter((question) => question.reason === "wrong").length ?? 0;
  const confusedCount = (exam?.questions.length ?? 0) - wrongCount;
  const message = saveError ?? error;

  const handleSave = async () => {
    if (!exam) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await onImport(exam);
    } catch (cause) {
      console.error("시험 결과 저장 실패:", cause);
      setSaveError("저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setIsSaving(false);
    }
  };

  return (
    <AppModal
      onClose={onClose}
      busy={isSaving}
      title="시험 결과 가져오기"
      description="시험지에서 ‘upsolve로 보내기’를 누른 뒤 여기에 붙여 넣으세요."
      footer={
        <>
          <AppButton variant="outline" color="gray" size="sm" onClick={onClose} disabled={isSaving}>
            취소
          </AppButton>
          <AppButton size="sm" onClick={handleSave} disabled={!exam} loading={isSaving}>
            오답 담기
          </AppButton>
        </>
      }
    >
      <AppTextarea
        aria-label="시험 결과"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setSaveError(null);
        }}
        rows={5}
        placeholder="복사한 결과를 붙여 넣으세요"
        resize="none"
      />

      {message && (
        <p role="alert" className="text-sm text-error">
          {message}
        </p>
      )}

      {exam && (
        <div className="p-4 bg-brand-soft rounded-md">
          <p className="text-sm font-semibold text-brand-ink">
            {exam.title} · {exam.correct} / {exam.total}
          </p>
          <p className="mt-1 text-sm text-text">
            {exam.questions.length === 0
              ? "틀리거나 헷갈린 문제가 없어요. 점수만 기록할게요."
              : `틀린 문제 ${wrongCount}개, 헷갈린 문제 ${confusedCount}개를 담을게요.`}
          </p>
        </div>
      )}
    </AppModal>
  );
}

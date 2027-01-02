import { useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppTextarea from "@/shared/ui/atoms/AppTextarea/AppTextarea";
import AppModal from "@/shared/ui/molecules/AppModal/AppModal";
import { parseSheetResult } from "@/entities/js-test/model/importResult";
import type { SheetResult } from "@/entities/js-test/model/importResult";

interface ImportResultDialogProps {
  /** 이미 푼 문제 수. 가져오면 지워진다 */
  answeredCount: number;
  onImport: (result: SheetResult) => void;
  onClose: () => void;
}

const FORM_ID = "js-test-import";

/** 따로 푼 시험지에서 복사한 결과를 붙여넣어 진단을 대신한다 */
export function ImportResultDialog({ answeredCount, onImport, onClose }: ImportResultDialogProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();

  const submit = () => {
    const parsed = parseSheetResult(text);
    if ("error" in parsed) setError(parsed.error);
    else onImport(parsed.result);
  };

  return (
    <AppModal
      onClose={onClose}
      title="시험지 결과 가져오기"
      description="JS 문법 시험지를 이미 풀었으면 진단평가를 다시 보지 않아도 돼요."
      formId={FORM_ID}
      onSubmit={submit}
      footer={
        <>
          <AppButton variant="outline" color="gray" onClick={onClose}>
            취소
          </AppButton>
          <AppButton type="submit" form={FORM_ID} disabled={!text.trim()}>
            가져오기
          </AppButton>
        </>
      }
    >
      <AppTextarea
        label="시험지에서 복사한 결과"
        placeholder="[JS 기본 문법 점검 TEST]로 시작하는 글을 붙여넣어요"
        rows={7}
        value={text}
        error={error}
        onChange={(event) => {
          setText(event.target.value);
          setError(undefined);
        }}
      />
      {answeredCount > 0 && <p className="text-base text-text">가져오면 여기서 풀던 {answeredCount}문제는 지워져요.</p>}
    </AppModal>
  );
}

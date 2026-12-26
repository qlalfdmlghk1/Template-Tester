import { useCallback, useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { cn } from "@/shared/lib/cn";
import type { AnswerResult, InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import { REPEAT_COUNT, formatSeconds, getSpeakingSeconds } from "../model/practice";
import { TalkTimer } from "./TalkTimer";

interface PracticeCardProps {
  item: InterviewAnswer;
  isSaving: boolean;
  isRecording: boolean;
  onRecordingChange: (isRecording: boolean) => void;
  /** 고친 답변을 바로 저장한다. 실패하면 던진다 */
  onEdit: (answer: string) => Promise<void>;
  onFinish: (result: AnswerResult) => void;
  onSkip: () => void;
}

const STEPS = ["말하기", "비교하고 고치기", "세 번 더 말하기"];

function Steps({ current }: { current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-3 sm:gap-x-5 gap-y-2 px-5 sm:px-6 py-3.5 border-b border-border list-none">
      {STEPS.map((label, index) => (
        <li key={label} aria-current={index === current ? "step" : undefined} className={cn("flex items-center gap-2 text-sm", index === current ? "font-semibold text-text" : "text-textSecondary")}>
          <span aria-hidden="true" className={cn("flex items-center justify-center w-6 h-6 rounded-full text-sm font-bold", index <= current ? "bg-hero text-hero-ink" : "bg-gray-100 text-textSecondary")}>
            {index < current ? <AppIcon name="check" size={14} /> : index + 1}
          </span>
          <span className={cn(index !== current && "sr-only sm:not-sr-only")}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

/** 질문 하나를 말하기 → 비교하고 고치기 → 세 번 더 말하기로 연습한다. 질문이 바뀌면 key로 새로 그린다 */
export function PracticeCard({ item, isSaving, isRecording, onRecordingChange, onEdit, onFinish, onSkip }: PracticeCardProps) {
  const [step, setStep] = useState(0);
  const [hasTalked, setHasTalked] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [isEdited, setIsEdited] = useState(false);
  const [repeats, setRepeats] = useState(0);
  const [showsAnswer, setShowsAnswer] = useState(false);

  const seconds = getSpeakingSeconds(draft ?? item.answer);
  const handleTalked = useCallback(() => setHasTalked(true), []);
  const handleRepeated = useCallback(() => setRepeats((prev) => prev + 1), []);

  const openAnswer = () => {
    setStep(1);
    if (!item.answer) setDraft("");
  };

  const saveDraft = async () => {
    if (draft === null) return;
    try {
      await onEdit(draft);
      setIsEdited(true);
      setDraft(null);
    } catch {
      // 실패 안내는 화면이 띄운다. 적던 글은 그대로 둔다
    }
  };

  return (
    <section aria-label="연습할 질문" className="overflow-hidden bg-surface rounded-lg shadow-card">
      <Steps current={step} />
      <div className="p-5 sm:p-6">
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <span className="px-2.5 py-1 rounded-sm bg-purple-100 text-purple-700">{item.category}</span>
        {item.isMissed ? (
          <span className="px-2.5 py-1 rounded-sm bg-brand-soft text-brand-ink">면접에서 막힌 질문</span>
        ) : (
          item.isCore && <span className="px-2.5 py-1 rounded-sm bg-brand-soft text-brand-ink">핵심 질문</span>
        )}
        {item.result === "fix" && <span className="px-2.5 py-1 rounded-sm bg-yellow-100 text-yellow-800">지난번에 고친 답변</span>}
      </p>
      <h2 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-text">{item.question}</h2>

      {step === 0 && (
        <>
          <p className="mt-2 mb-5 text-base text-textSecondary">
            {hasTalked ? "이제 내 답변과 비교해요." : item.answer ? "답변을 보지 말고 1분 동안 말해 보세요. 클로바노트를 켜 두고 말해도 좋아요." : "아직 적어 둔 답변이 없어요. 먼저 말해 보고 적어요."}
          </p>
          <TalkTimer startLabel={hasTalked ? "다시 말하기" : "1분 말하기"} isSecondary={hasTalked} isRecording={isRecording} onRecordingChange={onRecordingChange} onDone={handleTalked} />
          <div className="flex flex-wrap justify-between gap-2 mt-4">
            <AppButton size="lg" variant={hasTalked ? "solid" : "outline"} className="w-full sm:w-auto" onClick={openAnswer}>
              {item.answer ? "내 답변과 비교하기" : "답변 적기"}
            </AppButton>
            <AppButton size="lg" variant="ghost" color="gray" className="w-full sm:w-auto" onClick={onSkip}>
              다음 질문
            </AppButton>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          {item.note && (
            <div className="mt-4 p-4 rounded-md bg-brand-soft">
              <p className="text-sm font-semibold text-brand-ink">조심할 점</p>
              <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-text">{item.note}</p>
            </div>
          )}
          {draft === null ? (
            <p className="mt-4 p-4 sm:p-5 text-base leading-relaxed whitespace-pre-line rounded-md bg-background text-text">{item.answer}</p>
          ) : (
            <AppTextarea aria-label="내 답변" className="mt-4" value={draft} rows={8} autoResize maxRows={20} placeholder="결론 한 문장부터 적어 보세요" onChange={(event) => setDraft(event.target.value)} />
          )}
          {seconds > 0 && (
            <p className={cn("mt-3 text-sm", seconds > 75 ? "font-semibold text-primary" : "text-textSecondary")}>
              말하면 약 {formatSeconds(seconds)}
              {seconds > 75 && ". 조금 길어요"}
            </p>
          )}
          <div className="flex flex-wrap gap-2 mt-5">
            {draft === null ? (
              <>
                <AppButton size="lg" className="flex-1 sm:flex-none" onClick={() => setStep(2)}>
                  세 번 더 말하기
                </AppButton>
                <AppButton size="lg" variant="outline" className="flex-1 sm:flex-none" onClick={() => setDraft(item.answer)}>
                  고칠래요
                </AppButton>
              </>
            ) : (
              <>
                <AppButton size="lg" className="flex-1 sm:flex-none" loading={isSaving} disabled={!draft.trim()} onClick={saveDraft}>
                  저장
                </AppButton>
                <AppButton size="lg" variant="ghost" color="gray" disabled={isSaving} onClick={() => (item.answer ? setDraft(null) : onSkip())}>
                  {item.answer ? "취소" : "나중에"}
                </AppButton>
              </>
            )}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <p className="mt-2 mb-5 text-base text-textSecondary">답변을 보지 말고, 막힘없이 나올 때까지 말해 보세요.</p>
          <TalkTimer
            startLabel={repeats >= REPEAT_COUNT ? "한 번 더 말하기" : `${repeats + 1}번째 말하기`}
            isSecondary={repeats >= REPEAT_COUNT}
            header={
              <div role="img" aria-label={`세 번 중 ${Math.min(repeats, REPEAT_COUNT)}번 말했어요`} className="flex gap-2">
                {Array.from({ length: REPEAT_COUNT }, (_, index) => (
                  <span key={index} className={cn("flex items-center justify-center w-9 h-9 rounded-full text-base font-bold", index < repeats ? "bg-hero text-hero-ink" : "bg-brand-soft text-brand-ink")}>
                    {index < repeats ? <AppIcon name="check" size={18} /> : index + 1}
                  </span>
                ))}
              </div>
            }
            isRecording={isRecording}
            onRecordingChange={onRecordingChange}
            onDone={handleRepeated}
          />
          {showsAnswer && <p className="mt-4 p-4 text-base leading-relaxed whitespace-pre-line rounded-md bg-gray-100 text-text">{item.answer}</p>}
          <div className="flex flex-wrap justify-between gap-2 mt-4">
            <AppButton size="lg" variant={repeats >= REPEAT_COUNT ? "solid" : "outline"} className="w-full sm:w-auto" loading={isSaving} onClick={() => onFinish(isEdited ? "fix" : "good")}>
              {repeats >= REPEAT_COUNT ? "이 질문 끝내기" : "여기까지만 하기"}
            </AppButton>
            <AppButton size="lg" variant="ghost" color="gray" className="w-full sm:w-auto" onClick={() => setShowsAnswer((prev) => !prev)}>
              {showsAnswer ? "답변 가리기" : "답변 잠깐 보기"}
            </AppButton>
          </div>
        </>
      )}
      </div>
    </section>
  );
}

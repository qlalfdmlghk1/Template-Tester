import { useCallback, useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { Highlight } from "@/entities/interview-answer/model/highlight";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";
import type { AnswerResult } from "@/entities/interview-answer/model/interview-answer.type";
import { REPEAT_COUNT, getAskedLabel } from "../model/practice";
import { AnswerText } from "./AnswerText";
import { HighlightText } from "./HighlightText";
import { TalkTimer } from "./TalkTimer";
import { VersionPicker } from "./VersionPicker";

interface PracticeCardProps {
  item: AnswerView;
  onPickVersion: (name: string) => void;
  onHighlight: (item: AnswerView, highlights: Highlight[]) => Promise<void>;
  isSaving: boolean;
  isRecording: boolean;
  onRecordingChange: (isRecording: boolean) => void;
  /** 고친 답변을 바로 저장한다. 실패하면 던진다 */
  onEdit: (answer: string) => Promise<void>;
  onFinish: (result: AnswerResult) => void;
  onSkip: () => void;
}

const STEPS = ["말하기", "비교하고 수정하기", "세 번 더 말하기"];

function Steps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-x-3 sm:gap-x-5 list-none">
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
export function PracticeCard({ item, onPickVersion, onHighlight, isSaving, isRecording, onRecordingChange, onEdit, onFinish, onSkip }: PracticeCardProps) {
  const [step, setStep] = useState(0);
  const [hasTalked, setHasTalked] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [isEdited, setIsEdited] = useState(false);
  const [repeats, setRepeats] = useState(0);
  const [showsAnswer, setShowsAnswer] = useState(false);

  const handleTalked = useCallback(() => setHasTalked(true), []);
  const handleRepeated = useCallback(() => setRepeats((prev) => prev + 1), []);

  const openAnswer = () => {
    setStep(1);
    if (!item.answer) setDraft("");
  };

  /** 답변을 보다가 말하기부터 다시 한다 */
  const practiceAgain = () => {
    setHasTalked(false);
    setStep(0);
  };

  const keywords = item.highlights.map(({ start, end }) => item.answer.slice(start, end));
  // 첫 번째는 칠해 둔 말을 보고, 그다음부터는 보지 않고 말한다
  const showsKeywords = repeats === 0 && keywords.length > 0;
  const answerLabel = item.answer ? "답변 보기" : "답변 작성";
  // 적던 글이 사라지지 않게 수정하는 동안에는 숨긴다
  const switchLabel = step === 0 ? answerLabel : step === 1 && draft === null ? "연습하기" : null;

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
      <div className="flex items-center justify-between gap-3 min-h-[56px] px-5 sm:px-6 border-b border-border">
        <Steps current={step} />
        {/* 같은 자리를 눌러 질문과 답변을 오간다 */}
        {switchLabel && (
          <AppButton size="sm" variant="ghost" color="gray" className="shrink-0 -mr-3" iconRight={<AppIcon name="chevron-right" size={14} />} onClick={step === 0 ? openAnswer : practiceAgain}>
            {switchLabel}
          </AppButton>
        )}
      </div>
      {/* 말할 때는 질문과 시계만 가운데에 두고, 답변을 읽을 때는 왼쪽부터 읽는다 */}
      <div className={cn("p-5 sm:p-6", step !== 1 && "text-center")}>
      <p className={cn("flex flex-wrap items-center gap-2 text-sm font-semibold", step !== 1 && "justify-center")}>
        <span className="px-2.5 py-1 rounded-sm bg-purple-100 text-purple-700">{item.category}</span>
        {typeof item.askedBy === "string" && <span className="px-2.5 py-1 rounded-sm bg-green-100 text-green-800">{getAskedLabel(item.askedBy)}</span>}
        {item.isMissed ? (
          <span className="px-2.5 py-1 rounded-sm bg-brand-soft text-brand-ink">취약 질문</span>
        ) : (
          item.isCore && <span className="px-2.5 py-1 rounded-sm bg-brand-soft text-brand-ink">핵심 질문</span>
        )}
        {item.result === "fix" && <span className="px-2.5 py-1 rounded-sm bg-yellow-100 text-yellow-800">지난번에 수정한 답변</span>}
      </p>
      <h2 className="mt-3 text-2xl font-bold leading-snug tracking-tight break-keep text-text">{item.question}</h2>
      {item.versions.length > 0 && (
        <div className={cn("mt-3", step !== 1 && "[&>div]:justify-center")}>
          <VersionPicker versions={item.versions} value={item.version} disabled={draft !== null} onChange={onPickVersion} />
        </div>
      )}

      {step === 0 && (
        <>
          <p className="mt-2 text-base break-keep text-textSecondary">{hasTalked ? "이제 내 답변과 비교해요." : item.answer ? "답변을 보지 말고 말해 보세요." : "아직 적어 둔 답변이 없어요. 먼저 말해 보고 적어요."}</p>
          <TalkTimer
            startLabel={hasTalked ? "다시 말하기" : "1분 말하기"}
            isSecondary={hasTalked}
            nextAction={
              hasTalked ? (
                <AppButton key="answer" size="lg" onClick={openAnswer}>
                  {answerLabel}
                </AppButton>
              ) : (
                <AppButton key="skip" size="lg" variant="outline" onClick={onSkip}>
                  다음 질문
                </AppButton>
              )
            }
            isRecording={isRecording}
            onRecordingChange={onRecordingChange}
            onDone={handleTalked}
          />
        </>
      )}

      {step === 1 && (
        <>
          <div className="mt-5">
            <AnswerText item={item} draft={draft} onDraftChange={setDraft} onHighlight={onHighlight} />
          </div>
          {draft === null ? (
            <ActionBar hasDivider className="mt-5">
              <AppButton size="lg" variant="outline" onClick={() => setDraft(item.answer)}>
                수정하기
              </AppButton>
              <AppButton size="lg" onClick={() => setStep(2)}>
                세 번 더 말하기
              </AppButton>
            </ActionBar>
          ) : (
            <ActionBar hasDivider className="mt-5">
              <AppButton size="lg" variant="outline" disabled={isSaving} onClick={() => (item.answer ? setDraft(null) : onSkip())}>
                {item.answer ? "취소" : "나중에"}
              </AppButton>
              <AppButton size="lg" loading={isSaving} disabled={!draft.trim()} onClick={saveDraft}>
                저장
              </AppButton>
            </ActionBar>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <p className="mt-2 text-base break-keep text-textSecondary">{showsKeywords ? "처음에는 키워드만 보고 말해 보세요." : "답변을 보지 말고, 막힘없이 나올 때까지 말해 보세요."}</p>
          <TalkTimer
            startLabel={repeats >= REPEAT_COUNT ? "한 번 더 말하기" : `${repeats + 1}번째 말하기`}
            isSecondary={repeats >= REPEAT_COUNT}
            header={
              <>
              <div role="img" aria-label={`세 번 중 ${Math.min(repeats, REPEAT_COUNT)}번 말했어요`} className="flex gap-2">
                {Array.from({ length: REPEAT_COUNT }, (_, index) => (
                  <span key={index} className={cn("flex items-center justify-center w-9 h-9 rounded-full text-base font-bold", index < repeats ? "bg-hero text-hero-ink" : "bg-brand-soft text-brand-ink")}>
                    {index < repeats ? <AppIcon name="check" size={18} /> : index + 1}
                  </span>
                ))}
              </div>
              {showsKeywords && (
                <ul aria-label="키워드" className="flex flex-wrap justify-center gap-2 list-none">
                  {keywords.map((keyword, index) => (
                    <li key={index} className="px-3 py-1.5 text-base font-semibold rounded-md bg-hero-soft text-hero-ink">
                      {keyword}
                    </li>
                  ))}
                </ul>
              )}
              </>
            }
            isRecording={isRecording}
            onRecordingChange={onRecordingChange}
            onDone={handleRepeated}
            nextAction={
              <AppButton key="finish" size="lg" variant={repeats >= REPEAT_COUNT ? "solid" : "outline"} loading={isSaving} onClick={() => onFinish(isEdited ? "fix" : "good")}>
                {repeats >= REPEAT_COUNT ? "연습 완료" : "여기까지만 하기"}
              </AppButton>
            }
          >
            <AppButton size="sm" variant="ghost" color="gray" aria-expanded={showsAnswer} onClick={() => setShowsAnswer((prev) => !prev)}>
              {showsAnswer ? "답변 가리기" : "답변 잠깐 보기"}
            </AppButton>
            {showsAnswer && <p className="w-full p-4 text-left text-base leading-relaxed whitespace-pre-line rounded-md bg-gray-100 text-text"><HighlightText text={item.answer} highlights={item.highlights} /></p>}
          </TalkTimer>
        </>
      )}
      </div>
    </section>
  );
}

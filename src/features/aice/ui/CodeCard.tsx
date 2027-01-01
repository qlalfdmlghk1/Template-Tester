import { useId, useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AICE_TOPICS } from "@/entities/aice/model/items";
import type { AiceItem } from "@/entities/aice/model/items";
import { gradeAice, loadPython } from "../model/runner";
import type { AiceResult } from "../model/runner";

const DEEP_LEARNING = AICE_TOPICS.indexOf("딥러닝 모델");

interface CodeCardProps {
  item: AiceItem;
  /** 전에 외운 것을 다시 보는지. 외울 코드를 먼저 보여주지 않는다 */
  isReview: boolean;
  nextLabel: string;
  onPass: () => void;
  onMiss: () => void;
  onNext: () => void;
}

/** 외울 코드 하나. 보고, 가린 뒤 안 보고 쓰고, 실제로 돌려 채점한다 */
export function CodeCard({ item, isReview, nextLabel, onPass, onMiss, onNext }: CodeCardProps) {
  const id = useId();
  const [isHidden, setIsHidden] = useState(isReview);
  const [text, setText] = useState("");
  const [result, setResult] = useState<AiceResult | null>(null);
  const [step, setStep] = useState<"idle" | "loading" | "running">("idle");

  const check = async () => {
    if (step !== "idle" || result?.isCorrect || !text.trim()) return;
    setResult(null);
    setStep("loading");
    // 처음 한 번은 파이썬을 받느라 오래 걸려 따로 알린다
    await loadPython().catch(() => undefined);
    setStep("running");
    const graded = await gradeAice(item, text);
    setStep("idle");
    setResult(graded);
    if (graded.isCorrect) onPass();
  };
  const hide = () => {
    setIsHidden(true);
    // 쓰는 동안 미리 불러와 채점을 기다리지 않게 한다
    loadPython().catch(() => undefined);
  };
  const show = () => {
    setIsHidden(false);
    setResult(null);
    onMiss();
  };

  return (
    <div>
      <p className="text-sm font-semibold text-primary">{AICE_TOPICS[item.topic]}</p>
      <h3 className="mt-1 text-lg sm:text-xl font-bold leading-snug break-keep text-text">{item.question}</h3>
      <div className="mt-4 p-4 rounded-md bg-gray-50">
        <p className="text-sm text-textSecondary">이미 있는 것</p>
        <pre className="mt-1 text-sm sm:text-base font-mono whitespace-pre-wrap break-words text-text">{item.given}</pre>
      </div>

      {isHidden ? (
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            void check();
          }}
        >
          <label htmlFor={id} className="block text-base font-semibold text-text">
            안 보고 써 보세요
          </label>
          <textarea
            id={id}
            value={text}
            autoFocus
            readOnly={result?.isCorrect}
            rows={Math.max(3, item.key.split("\n").length + 1)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            onChange={(event) => {
              setText(event.target.value);
              setResult(null);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || !(event.ctrlKey || event.metaKey)) return;
              event.preventDefault();
              void check();
            }}
            className="block w-full mt-2 px-3 py-2.5 text-base leading-relaxed font-mono rounded-sm border border-gray-400 bg-surface text-text resize-y [field-sizing:content] read-only:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          <div role="status" className="mt-3 text-base">
            {step === "loading" && <p className="text-textSecondary">파이썬을 준비하고 있어요. 처음 한 번만 오래 걸려요 (약 40MB).</p>}
            {step === "running" && <p className="text-textSecondary">코드를 돌려 보고 있어요.</p>}
            {result?.isCorrect && (
              <>
                <p className="flex items-center gap-1.5 text-lg font-bold text-success">
                  <AppIcon name="check" size={20} />
                  정답이에요!
                </p>
                <p className="mt-1 text-text break-keep">{item.tip}</p>
                {item.topic === DEEP_LEARNING && !result.isTextOnly && <p className="mt-1 text-sm text-textSecondary">딥러닝은 실제로 학습하지 않고, 쓴 설정이 맞는지만 확인했어요.</p>}
                {result.isTextOnly && <p className="mt-1 text-sm text-textSecondary">파이썬을 불러오지 못해 글자만 견줬어요.</p>}
              </>
            )}
            {result && !result.isCorrect && <p className="break-words text-error">{result.message}</p>}
          </div>
        </form>
      ) : (
        <>
          <div className="mt-4 p-4 sm:p-5 rounded-md bg-brand-soft">
            <p className="text-sm font-semibold text-brand-ink">외울 코드</p>
            <pre className="mt-1.5 text-base font-mono font-semibold leading-relaxed whitespace-pre-wrap break-words text-brand-ink">{item.key}</pre>
          </div>
          <p className="mt-3 text-base break-keep text-text">{item.tip}</p>
        </>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-6">
        {!isHidden ? (
          <AppButton size="lg" className="sm:min-w-[200px]" onClick={hide}>
            가리고 써 보기
          </AppButton>
        ) : result?.isCorrect ? (
          <AppButton size="lg" className="sm:min-w-[200px]" autoFocus onClick={onNext}>
            {nextLabel}
          </AppButton>
        ) : (
          <>
            <AppButton size="lg" variant="ghost" color="gray" disabled={step !== "idle"} onClick={show}>
              외울 코드 보기
            </AppButton>
            <AppButton size="lg" className="sm:min-w-[200px]" disabled={!text.trim()} loading={step !== "idle"} onClick={check}>
              실행해서 확인
            </AppButton>
          </>
        )}
      </div>
    </div>
  );
}

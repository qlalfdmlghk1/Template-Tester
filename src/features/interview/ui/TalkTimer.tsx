import { useEffect, useState } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { useRecorder } from "@/shared/lib/useRecorder";

const TALK_SECONDS = 60;

interface TalkTimerProps {
  startLabel: string;
  onDone: () => void;
}

/** 1분 동안 말하며 녹음하고, 끝나면 바로 들어 본다 */
export function TalkTimer({ startLabel, onDone }: TalkTimerProps) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(TALK_SECONDS);
  const { audioUrl, isBlocked, start, stop } = useRecorder();
  const isTalking = endsAt !== null;

  useEffect(() => {
    if (endsAt === null) return;
    const finish = () => {
      setEndsAt(null);
      stop();
      onDone();
    };
    const timer = setInterval(() => {
      // 화면을 껐다 켜도 맞게 남은 시간을 시각으로 잰다
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) finish();
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt, onDone, stop]);

  const handleStart = () => {
    setSecondsLeft(TALK_SECONDS);
    setEndsAt(Date.now() + TALK_SECONDS * 1000);
    start();
  };

  const handleStop = () => {
    setEndsAt(null);
    stop();
    onDone();
  };

  if (isTalking) {
    return (
      <div>
        <p role="timer" aria-label="남은 시간" className="text-[40px] font-bold leading-none tabular-nums text-primary">
          {secondsLeft}
        </p>
        <div aria-hidden="true" className="h-2 mt-3 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-hero" style={{ width: `${(secondsLeft / TALK_SECONDS) * 100}%` }} />
        </div>
        {isBlocked && <p className="mt-3 text-sm text-textSecondary">마이크를 쓸 수 없어서 시간만 재요.</p>}
        <AppButton size="lg" className="w-full sm:w-auto mt-5" onClick={handleStop}>
          다 말했어요
        </AppButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {audioUrl && <audio controls src={audioUrl} aria-label="방금 녹음한 내 답변" className="w-full" />}
      <AppButton size="lg" variant={audioUrl ? "outline" : "solid"} className="w-full sm:w-auto sm:self-start" onClick={handleStart}>
        {startLabel}
      </AppButton>
    </div>
  );
}

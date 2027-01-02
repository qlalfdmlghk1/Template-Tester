import { useEffect, useState, type ReactNode } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppSwitch } from "@/shared/ui/atoms/AppSwitch";
import { useRecorder } from "@/shared/lib/useRecorder";

const TALK_SECONDS = 60;
const RADIUS = 54;
const RING_LENGTH = 2 * Math.PI * RADIUS;

const formatClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

interface TalkTimerProps {
  startLabel: string;
  /** 시계 위에 보여줄 것. 몇 번째 말하기인지 등 */
  header?: ReactNode;
  /** 말하기를 마쳐서 다음 할 일이 더 중요하면 시작 버튼을 약하게 보인다 */
  isSecondary?: boolean;
  /** 시작 버튼 옆에 둘 다음 할 일. 말하는 동안에는 숨긴다 */
  nextAction: ReactNode;
  /** 시계 아래에 둘 것 */
  children?: ReactNode;
  /** 켜야만 마이크를 쓴다. 폰에서 다른 녹음 앱과 마이크가 겹치지 않게 한다 */
  isRecording: boolean;
  onRecordingChange: (isRecording: boolean) => void;
  onDone: () => void;
}

/** 1분 동안 말하며 시간을 잰다. 녹음을 켜 두면 끝나고 바로 들어 본다 */
export function TalkTimer({ startLabel, header, isSecondary = false, nextAction, children, isRecording, onRecordingChange, onDone }: TalkTimerProps) {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(TALK_SECONDS);
  const { audioUrl, isBlocked, start, stop, clear } = useRecorder();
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
    if (isRecording) start();
    else clear();
  };

  const handleStop = () => {
    setEndsAt(null);
    stop();
    onDone();
  };

  const shownSeconds = isTalking ? secondsLeft : TALK_SECONDS;

  const talkButton = (
    <AppButton key="talk" size="lg" variant={!isTalking && isSecondary ? "outline" : "solid"} onClick={isTalking ? handleStop : handleStart}>
      {isTalking ? "다 말했어요" : startLabel}
    </AppButton>
  );

  return (
    <>
      <div className="flex flex-col items-center gap-5 py-7">
        {header}
        <div className="relative w-44 h-44">
          {isTalking && <span aria-hidden="true" className="absolute inset-3 rounded-full bg-brand-soft animate-ping [animation-duration:2s] motion-reduce:hidden" />}
          <svg viewBox="0 0 120 120" aria-hidden="true" className="relative w-full h-full -rotate-90">
            <circle cx="60" cy="60" r={RADIUS} strokeWidth="6" className="fill-background stroke-brand-soft" />
            <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={RING_LENGTH} strokeDashoffset={RING_LENGTH * (1 - shownSeconds / TALK_SECONDS)} className="stroke-hero" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
            <AppIcon name="microphone" size={26} className={isTalking ? "text-primary" : "text-textSecondary"} />
            <p role={isTalking ? "timer" : undefined} aria-label={isTalking ? "남은 시간" : undefined} className="text-4xl font-bold leading-none tabular-nums text-text">
              {formatClock(shownSeconds)}
            </p>
          </div>
        </div>
        {isTalking && isRecording && isBlocked && <p className="text-sm text-textSecondary">마이크를 쓸 수 없어서 시간만 재요.</p>}
        {!isTalking && audioUrl && <audio controls src={audioUrl} aria-label="방금 녹음한 내 답변" className="w-full max-w-[400px]" />}
        {!isTalking && <AppSwitch size="sm" label="여기서 녹음도 하기" checked={isRecording} onChange={onRecordingChange} />}
        {children}
      </div>
      <ActionBar>
        {isTalking ? (
          talkButton
        ) : isSecondary ? (
          <>
            {talkButton}
            {nextAction}
          </>
        ) : (
          <>
            {nextAction}
            {talkButton}
          </>
        )}
      </ActionBar>
    </>
  );
}

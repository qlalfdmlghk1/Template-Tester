import { useEffect, useRef, useState } from "react";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";

const SAVE_DELAY_MS = 800;

interface MemoFieldProps {
  memo: string;
  onSave: (memo: string) => void;
}

/** 하루 메모. 입력을 멈추면 저장하고, 다른 날로 넘어가면 남은 것을 바로 저장한다 (날짜를 key로 줘야 한다) */
export function MemoField({ memo, onSave }: MemoFieldProps) {
  const [text, setText] = useState(memo);
  const pendingRef = useRef<string | null>(null);
  const saveRef = useRef(onSave);

  useEffect(() => {
    saveRef.current = onSave;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      if (pendingRef.current === null) return;
      saveRef.current(pendingRef.current);
      pendingRef.current = null;
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(
    () => () => {
      if (pendingRef.current !== null) saveRef.current(pendingRef.current);
    },
    [],
  );

  return (
    <AppTextarea
      aria-label="오늘의 메모"
      placeholder="배운 것, 막힌 것, 느낀 점을 짧게 남겨 보세요"
      rows={3}
      maxLength={2000}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        pendingRef.current = event.target.value;
      }}
    />
  );
}

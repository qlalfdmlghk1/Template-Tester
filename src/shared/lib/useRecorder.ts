import { useCallback, useEffect, useRef, useState } from "react";

/** 소리를 녹음해 바로 들려준다. 녹음은 이 화면에만 있고 어디에도 저장하지 않는다 */
export function useRecorder() {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const takeRef = useRef(0);
  const urlRef = useRef<string | null>(null);

  const clear = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setAudioUrl(null);
  }, []);

  const stop = useCallback(() => {
    // 마이크 허락을 기다리는 중이면 그 결과를 버린다
    takeRef.current += 1;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    recorderRef.current = null;
  }, []);

  /** 마이크를 못 써도 실패로 보지 않는다. 시간만 재며 연습할 수 있다 */
  const start = useCallback(async () => {
    stop();
    clear();
    const take = takeRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (take !== takeRef.current) return release();
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = () => {
        release();
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
        setAudioUrl(urlRef.current);
      };
      recorder.start();
      recorderRef.current = recorder;
      setIsBlocked(false);
    } catch {
      if (take === takeRef.current) setIsBlocked(true);
    }
  }, [clear, stop]);

  useEffect(
    () => () => {
      stop();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    },
    [stop],
  );

  return { audioUrl, isBlocked, start, stop, clear };
}

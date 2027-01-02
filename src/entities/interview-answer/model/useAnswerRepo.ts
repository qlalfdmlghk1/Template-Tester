import { useCallback, useEffect, useRef, useState } from "react";
import { AnswerRepoError, loadAnswerRepo, saveAnswerRepo } from "../api/answerRepo.api";
import type { AnswerRepo } from "../api/answerRepo.api";
import { requireUserId } from "../api/interviewAnswer.api";
import { getAnswerChanges, pushAnswer, readAllAnswers } from "./answerSync";
import type { AnswerChanges } from "./answerSync";
import type { InterviewAnswer, InterviewAnswerPatch } from "./interview-answer.type";

/** 화면을 오갈 때마다 GitHub를 부르지 않게 두는 간격 */
const RESYNC_MS = 30_000;

interface AnswerStore {
  answers: InterviewAnswer[];
  isReady: boolean;
  updateAnswer: (id: string, patch: InterviewAnswerPatch) => Promise<void>;
  applyChanges: (changes: AnswerChanges) => Promise<void>;
}

/** 저장에 실패한 이유를 화면에 보여줄 말로 */
export function getSyncError(cause: unknown): string {
  if (cause instanceof AnswerRepoError) return cause.message;
  if ((cause as { code?: string } | null)?.code === "permission-denied") return "앱에 저장할 권한이 없어요. Firebase 규칙에 interviewAnswers를 먼저 더해 주세요.";
  return "연결하지 못했어요. 인터넷을 확인하고 다시 시도해 주세요.";
}

/** 비공개 레포와 앱을 맞춘다. 화면을 열 때 한 번, 그리고 답변을 고칠 때마다 */
export function useAnswerRepo({ answers, isReady, updateAnswer, applyChanges }: AnswerStore) {
  const [repo, setRepo] = useState<AnswerRepo | null>(null);
  const [isRepoLoading, setIsRepoLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** 마지막으로 레포에서 가져온 때 */
  const [pulledAt, setPulledAt] = useState<Date | null>(null);
  const hasSynced = useRef(false);
  const syncedAt = useRef(0);
  /** 잇달아 고쳐도 한 번에 하나씩 보내고, 같은 답변은 마지막 것만 보낸다 */
  const pushQueue = useRef<Promise<void>>(Promise.resolve());
  const lastEdits = useRef(new Map<string, symbol>());

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      const saved = await loadAnswerRepo(requireUserId()).catch(() => null);
      if (!isActive) return;
      setRepo(saved);
      setIsRepoLoading(false);
    };
    load().catch(() => isActive && setIsRepoLoading(false));
    return () => {
      isActive = false;
    };
  }, []);

  const sync = useCallback(
    async (target: AnswerRepo) => {
      syncedAt.current = Date.now();
      setIsSyncing(true);
      setError(null);
      try {
        const inputs = await readAllAnswers(target);
        for (const item of answers.filter((answer) => answer.isUnsynced)) {
          // 레포에서 다른 파일로 옮긴 질문이면 옮긴 곳에 적는다
          const category = inputs.find((input) => input.id === item.id)?.category ?? item.category;
          try {
            await pushAnswer(target, { ...item, category });
            await updateAnswer(item.id, { isUnsynced: false });
          } catch (cause) {
            // 하나를 못 보내도 레포에서 바뀐 것은 가져온다. 못 보낸 답변은 덮어쓰지 않고 다음에 다시 보낸다
            console.error("면접 답변 커밋 실패:", cause);
            setError(`앱에서 고친 답변을 GitHub에 보내지 못했어요. ${getSyncError(cause)}`);
          }
        }
        // answers에는 방금 보낸 답변이 아직 안 보낸 것으로 남아 있어, 먼저 읽은 옛 답변으로 덮이지 않는다
        const changes = getAnswerChanges(answers, inputs);
        if (changes.upserts.length > 0 || changes.removedIds.length > 0) await applyChanges(changes);
        setPulledAt(new Date());
      } catch (cause) {
        console.error("면접 답변 레포 연결 실패:", cause);
        setError(getSyncError(cause));
        throw cause;
      } finally {
        setIsSyncing(false);
      }
    },
    [answers, updateAnswer, applyChanges],
  );

  useEffect(() => {
    if (!isReady || !repo || hasSynced.current) return;
    hasSynced.current = true;
    // 실패 이유는 error로 보여준다
    sync(repo).catch(() => undefined);
  }, [isReady, repo, sync]);

  // 앱을 켜 둔 채 GitHub에서 고치고 돌아와도 바뀐 답변이 보이게 한다
  useEffect(() => {
    if (!isReady || !repo) return;
    const handleReturn = () => {
      if (document.visibilityState !== "visible" || !hasSynced.current || isSyncing || Date.now() - syncedAt.current < RESYNC_MS) return;
      sync(repo).catch(() => undefined);
    };
    document.addEventListener("visibilitychange", handleReturn);
    return () => document.removeEventListener("visibilitychange", handleReturn);
  }, [isReady, repo, isSyncing, sync]);

  /** 연결이 되는지 먼저 확인하고 계정에 저장한다 */
  const connect = useCallback(
    async (next: AnswerRepo) => {
      await sync(next);
      hasSynced.current = true;
      await saveAnswerRepo(requireUserId(), next);
      setRepo(next);
    },
    [sync],
  );

  const disconnect = useCallback(async () => {
    await saveAnswerRepo(requireUserId(), null);
    setRepo(null);
    setError(null);
  }, []);

  /** 앱에 먼저 저장하고 레포에 커밋한다. 커밋을 못 해도 글은 남고 다음에 맞출 때 보낸다 */
  const editAnswer = useCallback(
    async (item: InterviewAnswer, patch: InterviewAnswerPatch): Promise<void> => {
      if (patch.answer === undefined) return updateAnswer(item.id, patch);
      const { answer } = patch;
      const edit = Symbol(item.id);
      lastEdits.current.set(item.id, edit);
      const isLast = () => lastEdits.current.get(item.id) === edit;
      await updateAnswer(item.id, { ...patch, isUnsynced: true });
      if (!repo) return;
      pushQueue.current = pushQueue.current.then(async () => {
        if (!isLast()) return;
        try {
          await pushAnswer(repo, { ...item, answer });
          if (isLast()) await updateAnswer(item.id, { isUnsynced: false });
          setError(null);
        } catch (cause) {
          console.error("면접 답변 커밋 실패:", cause);
          setError(getSyncError(cause));
        }
      });
      await pushQueue.current;
    },
    [repo, updateAnswer],
  );

  return { repo, isRepoLoading, isSyncing, pulledAt, error, sync, connect, disconnect, editAnswer };
}

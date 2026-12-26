import { collection, doc, getDocs, query, updateDoc, where, writeBatch } from "firebase/firestore";
import { auth, db } from "@/shared/api/firebase";
import type { AnswerChanges } from "../model/answerSync";
import type { InterviewAnswer, InterviewAnswerPatch } from "../model/interview-answer.type";

const ANSWERS = "interviewAnswers";

export function requireUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요합니다.");
  return user.uid;
}

const toDocId = (userId: string, id: string) => `${userId}__${id}`;

export async function getInterviewAnswers(): Promise<InterviewAnswer[]> {
  const userId = requireUserId();
  const snapshot = await getDocs(query(collection(db, ANSWERS), where("userId", "==", userId)));
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id.slice(userId.length + 2) }) as InterviewAnswer).sort((a, b) => a.order - b.order);
}

/** 레포에서 바뀐 것을 한 번에 저장한다. 연습 기록은 그대로 둔다 */
export async function applyAnswerChanges({ upserts, removedIds }: AnswerChanges): Promise<void> {
  const userId = requireUserId();
  const batch = writeBatch(db);
  upserts.forEach(({ input: { id, ...input }, order, isNew }) => {
    const target = doc(db, ANSWERS, toDocId(userId, id));
    if (isNew) batch.set(target, { ...input, userId, order, previousAnswer: "", practicedOn: null, result: null, reviewedOn: null, isUnsynced: false });
    else batch.update(target, { ...input, order });
  });
  removedIds.forEach((id) => batch.delete(doc(db, ANSWERS, toDocId(userId, id))));
  await batch.commit();
}

export async function updateInterviewAnswer(id: string, patch: InterviewAnswerPatch): Promise<void> {
  await updateDoc(doc(db, ANSWERS, toDocId(requireUserId(), id)), { ...patch });
}

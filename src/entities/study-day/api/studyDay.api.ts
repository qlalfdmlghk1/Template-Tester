import { collection, doc, getDocs, increment, query, setDoc, where } from "firebase/firestore";
import { auth, db } from "@/shared/api/firebase";
import type { StudyDay } from "../model/study-day.type";

const STUDY_DAYS = "studyDays";

function requireUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요합니다.");
  return user.uid;
}

/** 문서가 없으면 만들고, 있으면 넘긴 칸만 바꾼다 */
function mergeDay(dateKey: string, data: object): Promise<void> {
  const userId = requireUserId();
  return setDoc(doc(db, STUDY_DAYS, `${userId}__${dateKey}`), { ...data, userId, dateKey }, { merge: true });
}

export async function getStudyDays(): Promise<StudyDay[]> {
  const snapshot = await getDocs(query(collection(db, STUDY_DAYS), where("userId", "==", requireUserId())));
  return snapshot.docs.map((item) => {
    const data = item.data();
    return {
      dateKey: data.dateKey as string,
      todos: (data.todos ?? []) as StudyDay["todos"],
      memo: (data.memo ?? "") as string,
      csReviewed: (data.csReviewed ?? 0) as number,
    };
  });
}

export function saveStudyDay(dateKey: string, patch: Partial<Pick<StudyDay, "todos" | "memo">>): Promise<void> {
  return mergeDay(dateKey, patch);
}

export function countCsReview(dateKey: string): Promise<void> {
  return mergeDay(dateKey, { csReviewed: increment(1) });
}

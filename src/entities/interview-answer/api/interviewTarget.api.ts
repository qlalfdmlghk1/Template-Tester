import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/shared/api/firebase";
import { requireUserId } from "./interviewAnswer.api";

// 본인만 읽고 쓰는 설정 문서(문서 ID = uid). 레포 연결과 같은 문서를 쓴다
const SETTINGS = "calendarSettings";

/** 준비하는 회사의 버전 이름. 고르지 않았으면 null */
export async function getInterviewTarget(): Promise<string | null> {
  return (await getDoc(doc(db, SETTINGS, requireUserId()))).data()?.interviewTarget ?? null;
}

export async function saveInterviewTarget(target: string | null): Promise<void> {
  await setDoc(doc(db, SETTINGS, requireUserId()), { interviewTarget: target }, { merge: true });
}

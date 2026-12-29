import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/shared/api/firebase";
import { EMPTY_GOAL } from "../model/goal.type";
import type { Goal } from "../model/goal.type";

// 본인만 읽고 쓰는 설정 문서(문서 ID = uid)
const SETTINGS = "calendarSettings";

function getSettingsRef() {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요합니다.");
  return doc(db, SETTINGS, user.uid);
}

export async function getGoal(): Promise<Goal> {
  return { ...EMPTY_GOAL, ...(await getDoc(getSettingsRef())).data()?.goal };
}

export async function saveGoal(goal: Goal): Promise<void> {
  await setDoc(getSettingsRef(), { goal }, { mergeFields: ["goal"] });
}

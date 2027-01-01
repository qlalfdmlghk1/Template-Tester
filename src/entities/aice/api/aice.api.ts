import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/shared/api/firebase";
import type { AiceStudy } from "../model/aiceStudy";

// 본인만 읽고 쓰는 설정 문서(문서 ID = uid)
const SETTINGS = "calendarSettings";

function getSettingsRef() {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요합니다.");
  return doc(db, SETTINGS, user.uid);
}

/** 아직 시작하지 않았으면 null */
export async function getAiceStudy(): Promise<AiceStudy | null> {
  return (await getDoc(getSettingsRef())).data()?.aice ?? null;
}

export async function saveAiceStudy(aice: AiceStudy): Promise<void> {
  await setDoc(getSettingsRef(), { aice }, { mergeFields: ["aice"] });
}

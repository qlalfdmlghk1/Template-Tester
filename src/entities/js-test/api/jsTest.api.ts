import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/shared/api/firebase";
import type { JsTest } from "../model/js-test.type";

// 본인만 읽고 쓰는 설정 문서(문서 ID = uid)
const SETTINGS = "calendarSettings";

function getSettingsRef() {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요합니다.");
  return doc(db, SETTINGS, user.uid);
}

/** 아직 시작하지 않았으면 null */
export async function getJsTest(): Promise<JsTest | null> {
  return (await getDoc(getSettingsRef())).data()?.jsTest ?? null;
}

/** 지운 답이 남지 않게 jsTest 칸을 통째로 바꾼다 */
export async function saveJsTest(jsTest: JsTest): Promise<void> {
  await setDoc(getSettingsRef(), { jsTest }, { mergeFields: ["jsTest"] });
}

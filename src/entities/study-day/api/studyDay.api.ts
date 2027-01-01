import { collection, doc, getDocs, increment, query, setDoc, where } from "firebase/firestore";
import { auth, db } from "@/shared/api/firebase";
import { createStudyDay } from "../model/study-day.type";
import type { DayAvailability, StudyDay, StudyDayPatch, StudySession, StudyStep } from "../model/study-day.type";

const STUDY_DAYS = "studyDays";

function requireUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요합니다.");
  return user.uid;
}

/** 처음에는 종류 대신 순서 번호(0 주말, 1~4 평일)로 저장했다 */
const LEGACY_KINDS: StudySession["kind"][] = ["weekend", "retry", "retry", "explain", "new"];

/** AICE 화면이 생기기 전에 저장한 순서에도 여는 곳을 잇는다 */
const toStep = (step: StudyStep): StudyStep => (!step.path && step.label.startsWith("AICE") ? { ...step, path: "/aice" } : step);

function toSession(raw: StudySession & { step?: number }): StudySession {
  const { step, ...session } = raw;
  return { ...session, steps: (session.steps ?? []).map(toStep), isFill: session.isFill ?? false, makeupFor: session.makeupFor ?? null, kind: session.kind ?? LEGACY_KINDS[step ?? 4] ?? "new" };
}

/** 예전에 "늦게"로 고른 날은 가벼운 날로, "휴일"로 고른 날은 보통으로 하는 휴일로 본다 */
function toChoice(raw: DayAvailability | "late" | "holiday" | null | undefined, isHoliday = false): Pick<StudyDay, "availability" | "isHoliday"> {
  if (raw === "holiday") return { availability: "ok", isHoliday: true };
  return { availability: raw === "late" ? "light" : (raw ?? null), isHoliday };
}

/** 문서가 없으면 만들고, 있으면 넘긴 칸만 바꾼다 */
function mergeDay(dateKey: string, data: object): Promise<void> {
  const userId = requireUserId();
  return setDoc(doc(db, STUDY_DAYS, `${userId}__${dateKey}`), { ...data, userId, dateKey }, { merge: true });
}

export async function getStudyDays(): Promise<StudyDay[]> {
  const snapshot = await getDocs(query(collection(db, STUDY_DAYS), where("userId", "==", requireUserId())));
  return snapshot.docs.map((item) => {
    const data = item.data() as Partial<StudyDay> & Pick<StudyDay, "dateKey">;
    return { ...createStudyDay(data.dateKey), ...data, ...toChoice(data.availability, data.isHoliday), sessions: (data.sessions ?? []).map(toSession) };
  });
}

export function saveStudyDay(dateKey: string, patch: StudyDayPatch): Promise<void> {
  return mergeDay(dateKey, patch);
}

export function countCsReview(dateKey: string): Promise<void> {
  return mergeDay(dateKey, { csReviewed: increment(1) });
}

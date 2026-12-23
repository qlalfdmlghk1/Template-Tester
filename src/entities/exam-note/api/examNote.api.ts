import { collection, deleteDoc, doc, getDocs, query, updateDoc, where, writeBatch } from "firebase/firestore";
import { auth, db } from "@/shared/api/firebase";
import type { ExamNote, ExamNoteReview, ExamRecord } from "../model/exam-note.type";

const NOTES = "examNotes";
const RECORDS = "examRecords";

export function requireUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error("로그인이 필요합니다.");
  return user.uid;
}

async function getOwned<T>(name: string): Promise<T[]> {
  const snapshot = await getDocs(query(collection(db, name), where("userId", "==", requireUserId())));
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }) as T);
}

export function getExamNotes(): Promise<ExamNote[]> {
  return getOwned<ExamNote>(NOTES);
}

export async function getExamRecords(): Promise<ExamRecord[]> {
  const records = await getOwned<ExamRecord>(RECORDS);
  return records.sort((a, b) => b.takenAt - a.takenAt);
}

/** 응시 기록과 오답을 한 번에 저장한다 — 하나라도 실패하면 아무것도 남지 않는다 */
export async function saveExam(record: ExamRecord, notes: ExamNote[]): Promise<void> {
  const batch = writeBatch(db);
  const { id: recordId, ...recordData } = record;
  batch.set(doc(db, RECORDS, recordId), recordData);
  notes.forEach(({ id, ...data }) => batch.set(doc(db, NOTES, id), data));
  await batch.commit();
}

export async function updateExamNoteReview(id: string, review: ExamNoteReview): Promise<void> {
  await updateDoc(doc(db, NOTES, id), { ...review });
}

export async function deleteExamNote(id: string): Promise<void> {
  await deleteDoc(doc(db, NOTES, id));
}

import { useEffect, useState } from "react";
import { getWrongNotes } from "../api/wrong-note.api";
import type { WrongNote } from "./wrong-note.type";

/** 내 오답노트. 보조 정보로 쓰는 화면용이라 못 불러와도 빈 목록으로 둔다 */
export function useWrongNotes(): WrongNote[] {
  const [notes, setNotes] = useState<WrongNote[]>([]);

  useEffect(() => {
    getWrongNotes()
      .then(setNotes)
      .catch((error) => console.error("오답노트 조회 실패:", error));
  }, []);

  return notes;
}

import { useEffect, useState } from "react";
import { getWrongNotes } from "@/entities/wrong-note/api/wrong-note.api";
import type { WrongNote } from "@/entities/wrong-note/model/wrong-note.type";

/** 다시 풀 문제를 고를 오답노트. 못 불러와도 새 문제를 권하면 되므로 화면을 막지 않는다 */
export function useWrongNotes(): WrongNote[] {
  const [notes, setNotes] = useState<WrongNote[]>([]);

  useEffect(() => {
    getWrongNotes()
      .then(setNotes)
      .catch((error) => console.error("오답노트 조회 실패:", error));
  }, []);

  return notes;
}

import { getCategoryLabel } from "@/shared/lib/options";
import type { WrongNote } from "./wrong-note.type";

/** 못 푼 문제가 많은 알고리즘 유형 순 */
export function getWeakCategories(notes: Pick<WrongNote, "category" | "result">[], limit = 5): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  notes
    .filter((note) => note.category && note.result !== "correct")
    .forEach((note) => counts.set(note.category, (counts.get(note.category) ?? 0) + 1));

  return [...counts]
    .map(([category, count]) => ({ name: getCategoryLabel(category), count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

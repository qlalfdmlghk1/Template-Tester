const CHOICE_MARKS = ["①", "②", "③", "④", "⑤", "⑥"];

export function getChoiceMark(index: number): string {
  return CHOICE_MARKS[index] ?? `${index + 1}.`;
}

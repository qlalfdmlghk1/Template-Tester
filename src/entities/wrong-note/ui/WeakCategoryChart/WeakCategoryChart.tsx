import { useMemo } from "react";
import { AppChart, ChartCard, getBarOption } from "@/shared/ui/molecules/AppChart";
import type { ChartTheme } from "@/shared/ui/molecules/AppChart";
import { getWeakCategories } from "../../model/weakCategories";
import type { WrongNote } from "../../model/wrong-note.type";

/** 오답노트에서 못 푼 문제가 많은 알고리즘 유형 */
export function WeakCategoryChart({ notes }: { notes: WrongNote[] }) {
  const categories = useMemo(() => getWeakCategories(notes), [notes]);
  const getOption = useMemo(() => {
    const items = categories.map(({ name, count }) => ({ name, value: count }));
    return (theme: ChartTheme) => getBarOption(theme, items, { unit: "개", isHorizontal: true });
  }, [categories]);

  return (
    <ChartCard title="자주 틀린 유형" description="오답노트에서 못 푼 문제를 셌어요">
      {categories.length === 0 ? (
        <p className="py-6 text-sm text-textSecondary">오답노트에 유형을 적으면 여기에 모여요.</p>
      ) : (
        <AppChart
          label="유형별 오답 수"
          height={categories.length * 36}
          getOption={getOption}
          rows={categories.map(({ name, count }) => [name, `${count}개`])}
        />
      )}
    </ChartCard>
  );
}

import { useState } from "react";
import Navbar from "@/widgets/Navbar/Navbar";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTabs } from "@/shared/ui/atoms/AppTabs";
import { useToast } from "@/shared/ui/molecules/AppToast";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import { getStudyDateKey } from "@/shared/lib/date";
import { useTabParam } from "@/shared/lib/useTabParam";
import { AICE_PER_DAY, EMPTY_AICE, getLearnedCount, getTodayIds, getTopicProgress, getWrittenCount, missCard, writeCard } from "@/entities/aice/model/aiceStudy";
import type { AiceStudy } from "@/entities/aice/model/aiceStudy";
import { AICE_IDS, getAiceItem } from "@/entities/aice/model/items";
import { useAiceStudy } from "@/entities/aice/model/useAiceStudy";
import { CodeBook } from "@/features/aice/ui/CodeBook";
import { CodeCard } from "@/features/aice/ui/CodeCard";
import { TopicProgress } from "@/features/aice/ui/TopicProgress";
import { getDaysBetween } from "@/features/study-diary/model/pace";
import { AICE_EXAM } from "@/features/study-diary/model/routine";

const TABS = ["today", "book"] as const;

export default function Aice() {
  const { showToast } = useToast();
  const { state, isLoading, hasError, update } = useAiceStudy();
  const [tab, setTab] = useTabParam(TABS, "today");
  /** 오늘 것을 마치고 더 하기로 한 수 */
  const [extra, setExtra] = useState(0);
  /** 지금 펼친 카드. 맞히면 목록에서 빠지지만 다음을 누를 때까지 남겨 둔다 */
  const [openId, setOpenId] = useState<string | null>(null);

  const todayKey = getStudyDateKey(new Date());
  const queue = getTodayIds(state, todayKey, extra);
  const currentId = openId ?? queue[0];
  const left = queue.filter((id) => id !== currentId);
  const written = getWrittenCount(state, todayKey);
  const daysLeft = getDaysBetween(todayKey, AICE_EXAM);

  const save = (change: (prev: AiceStudy) => AiceStudy) =>
    update((prev) => change(prev ?? EMPTY_AICE)).catch((error) => {
      console.error("AICE 기록 저장 실패:", error);
      showToast("저장하지 못했어요. 인터넷을 확인해 주세요.", "error");
    });

  const moveOn = () => {
    setOpenId(left[0] ?? null);
    window.scrollTo({ top: 0 });
  };
  const practice = (id: string) => {
    setOpenId(id);
    setTab("today");
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader title="AICE" description="시험에 자주 쓰는 코드를 외우고, 안 보고 써서 바로 채점해요." />
        {hasError && (
          <p role="alert" className="p-5 text-sm bg-surface rounded-lg shadow-card text-error">
            기록을 불러오지 못했어요. 새로고침해 주세요.
          </p>
        )}
        {isLoading && <p className="py-12 text-center text-textSecondary">불러오는 중...</p>}
        {!isLoading && !hasError && (
          <>
            <AppTabs
              ariaLabel="AICE 보기"
              items={[
                { value: "today", label: "오늘의 코드" },
                { value: "book", label: "암기장" },
              ]}
              value={tab}
              onChange={setTab}
            />
            <div className="mt-4">
              {tab === "book" ? (
                <CodeBook learnedIds={new Set(Object.keys(state?.cards ?? {}))} onPractice={practice} />
              ) : (
                <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] items-start gap-3 sm:gap-4">
                  <section aria-label="오늘의 코드" className="min-w-0 p-5 sm:p-6 bg-surface rounded-lg shadow-card">
                    {currentId ? (
                      <>
                        <p className="mb-4 text-sm text-textSecondary tabular-nums">
                          오늘 <strong className="text-text">{written}개</strong> 완료, 남은 코드 {queue.length}개
                        </p>
                        <CodeCard
                          key={currentId}
                          item={getAiceItem(currentId)}
                          isReview={Boolean(state?.cards[currentId]) && !state?.log[todayKey]?.includes(currentId)}
                          nextLabel={left.length > 0 ? "다음 코드" : "오늘의 코드 완료"}
                          onPass={() => {
                            setOpenId(currentId);
                            save((prev) => writeCard(prev, currentId, todayKey));
                          }}
                          onMiss={() => save((prev) => missCard(prev, currentId, todayKey))}
                          onNext={moveOn}
                        />
                      </>
                    ) : (
                      <div className="py-8 text-center">
                        <h2 className="text-xl font-bold text-text">{written > 0 ? `오늘의 코드 ${written}개를 완료했어요!` : "오늘 복습할 코드가 없어요"}</h2>
                        <p className="mt-1 text-base text-textSecondary">{getLearnedCount(state) < AICE_IDS.length ? "내일 다시 보고, 새 코드를 이어서 외워요." : "코드를 모두 외웠어요. 잊을 때가 되면 다시 나와요."}</p>
                        {getLearnedCount(state) < AICE_IDS.length && (
                          <AppButton fullWidth size="lg" variant="outline" className="mt-5" onClick={() => setExtra((prev) => prev + AICE_PER_DAY)}>
                            {AICE_PER_DAY}개 더 외우기
                          </AppButton>
                        )}
                      </div>
                    )}
                  </section>
                  <TopicProgress topics={getTopicProgress(state)} daysLabel={daysLeft > 0 ? `시험 D-${daysLeft}` : daysLeft === 0 ? "오늘 시험" : "시험 끝"} />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

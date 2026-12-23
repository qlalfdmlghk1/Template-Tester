import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppIconTile } from "@/shared/ui/atoms/AppIconTile";
import AppFallback from "@/shared/ui/molecules/AppFallback/AppFallback";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { getTodayKey } from "@/shared/lib/date";
import type { ExamNote } from "@/entities/exam-note/model/exam-note.type";
import { isDue } from "@/features/exam-note/model/schedule";
import type { ReviewOutcome } from "@/features/exam-note/model/schedule";
import { useExamNotes } from "@/features/exam-note/model/useExamNotes";
import { ExamReviewPanel } from "@/features/exam-note/ui/ExamReviewPanel";

export default function CsNotesReview() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { notes, isLoading, hasError, reload, reviewNote } = useExamNotes();
  // 풀 때마다 다음 날짜가 바뀌어 '오늘 문제'가 줄어들므로, 처음 불러온 목록을 고정해 두고 푼다
  const [queue, setQueue] = useState<ExamNote[] | null>(null);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isLoading || hasError || queue) return;
    const todayKey = getTodayKey();
    setQueue(notes.filter((note) => isDue(note, todayKey)));
  }, [isLoading, hasError, notes, queue]);

  const current = queue?.[index];

  const handleFinish = async (outcome: ReviewOutcome) => {
    if (!current) return;
    setIsSaving(true);
    try {
      await reviewNote(current, outcome);
      if (outcome !== "wrong") setCorrectCount((count) => count + 1);
      setIndex((prev) => prev + 1);
      window.scrollTo({ top: 0 });
    } catch (error) {
      console.error("복습 결과 저장 실패:", error);
      showToast("저장하지 못했어요. 다시 눌러 주세요.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-[720px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <div className="flex items-center justify-between mb-3">
          <AppButton variant="ghost" color="gray" size="sm" className="-ml-2" onClick={() => navigate("/theory")}>
            ← CS 오답
          </AppButton>
          {queue && current && (
            <span className="text-sm text-textSecondary tabular-nums">
              {index + 1} / {queue.length}
            </span>
          )}
        </div>

        {hasError && <AppFallback type="error" onAction={reload} />}
        {!queue && !hasError && <p className="py-12 text-center text-textSecondary">불러오는 중...</p>}

        {queue && current && (
          <>
            <div className="h-1.5 mb-4 bg-border rounded-full overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${(index / queue.length) * 100}%` }} />
            </div>
            <ExamReviewPanel key={current.id} note={current} isSaving={isSaving} onFinish={handleFinish} />
          </>
        )}

        {queue && !current && (
          <div className="px-6 py-12 text-center bg-surface border border-border rounded-lg shadow-card">
            <AppIconTile name={queue.length > 0 ? "trophy" : "check-circle"} className="mb-4" />
            <h2 className="text-xl font-bold text-text">
              {queue.length > 0 ? `${queue.length}문제 중 ${correctCount}개를 맞혔어요` : "오늘 다시 풀 문제가 없어요"}
            </h2>
            <p className="mt-2 text-sm text-textSecondary">
              {queue.length > correctCount ? "틀린 문제는 내일 다시 나와요." : "다음 복습 날에 다시 만나요."}
            </p>
            <AppButton className="mt-6" size="lg" onClick={() => navigate("/theory")}>
              목록으로
            </AppButton>
          </div>
        )}
      </div>
    </div>
  );
}

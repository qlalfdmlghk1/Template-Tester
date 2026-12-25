import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTabs } from "@/shared/ui/atoms/AppTabs";
import AppConfirmDialog from "@/shared/ui/molecules/AppConfirmDialog/AppConfirmDialog";
import AppFallback from "@/shared/ui/molecules/AppFallback/AppFallback";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { cn } from "@/shared/lib/cn";
import { getStudyDateKey, getTodayKey } from "@/shared/lib/date";
import type { ExamImport } from "@/entities/exam-note/model/exam-note.type";
import { getWeeklyReviews } from "@/features/exam-note/model/examStats";
import { getForecast, getMastery, groupBySchedule, isDue, isLearned } from "@/features/exam-note/model/schedule";
import { useExamNotes } from "@/features/exam-note/model/useExamNotes";
import { ExamImportDialog } from "@/features/exam-note/ui/ExamImportDialog";
import { ExamNoteRow } from "@/features/exam-note/ui/ExamNoteRow";
import { ExamTrend } from "@/features/exam-note/ui/ExamTrend";
import { ExamRecordCard } from "@/features/exam-note/ui/ExamRecordCard";
import { ReviewHero } from "@/features/exam-note/ui/ReviewHero";
import { TopicAccuracy } from "@/features/exam-note/ui/TopicAccuracy";
import { TopicMastery } from "@/features/exam-note/ui/TopicMastery";
import { WeeklyReviews } from "@/features/exam-note/ui/WeeklyReviews";
import { useStudyDays } from "@/features/study-diary/model/useStudyDays";

const STATUS_OPTIONS = [
  { value: "active", label: "전체" },
  { value: "wrong", label: "틀림" },
  { value: "confused", label: "헷갈림" },
  { value: "learned", label: "익힘" },
];

export default function CsNotes() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { notes, records, isLoading, hasError, reload, importExam, removeNote } = useExamNotes();
  const [searchParams] = useSearchParams();
  // Daily의 기록에서 점수를 누르면 통계를 바로 연다
  const [tab, setTab] = useState<"review" | "notes" | "records">(searchParams.get("tab") === "records" ? "records" : "review");
  const { days } = useStudyDays();
  const weeklyReviews = useMemo(() => getWeeklyReviews(days, getStudyDateKey(new Date())), [days]);
  const [status, setStatus] = useState("active");
  const [topic, setTopic] = useState("");
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const todayKey = getTodayKey();
  const dueCount = notes.filter((note) => isDue(note, todayKey)).length;
  const mastery = getMastery(notes);
  const topicCount = notes.filter((note) => note.topic === topic && !isLearned(note)).length;
  const visibleNotes = notes
    .filter((note) => {
      if (topic && note.topic !== topic) return false;
      if (status === "learned") return isLearned(note);
      return !isLearned(note) && (status === "active" || note.reason === status);
    })
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate) || a.topic.localeCompare(b.topic));

  const groups = groupBySchedule(visibleNotes, todayKey);

  const handleImport = async (exam: ExamImport) => {
    const added = await importExam(exam);
    setIsImportOpen(false);
    showToast(added > 0 ? `${added}문제를 담았어요.` : "점수를 기록했어요. 새로 담을 문제는 없어요.", "success");
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await removeNote(deleteId);
    } catch (error) {
      console.error("시험 오답 삭제 실패:", error);
      showToast("삭제하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    }
    setDeleteId(null);
  };

  const isEmpty = !isLoading && !hasError && notes.length === 0 && records.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader
          title="CS"
          description="모의고사에서 틀린 문제를 잊을 때쯤 다시 풀어요."
          actions={
            <AppButton onClick={() => setIsImportOpen(true)}>
              결과 가져오기
            </AppButton>
          }
        />

        {isLoading && <p className="py-12 text-center text-textSecondary">불러오는 중...</p>}

        {!isLoading && hasError && <AppFallback type="error" onAction={reload} />}

        {isEmpty && (
          <AppFallback
            type="empty"
            title="아직 담은 오답이 없어요"
            description="시험지에서 ‘보내기’를 누르고 결과를 가져오세요."
            buttonText="결과 가져오기"
            buttonIcon={null}
            onAction={() => setIsImportOpen(true)}
          />
        )}

        {!isLoading && !hasError && !isEmpty && (
          <>
            <AppTabs
              ariaLabel="CS 보기"
              items={[
                { value: "review", label: "복습" },
                { value: "notes", label: "오답", count: notes.length },
                { value: "records", label: "통계" },
              ]}
              value={tab}
              onChange={setTab}
            />

            {tab === "review" && (
              <div className="flex flex-col gap-3 sm:gap-4 mt-4">
                <ReviewHero dueCount={dueCount} forecast={getForecast(notes, todayKey)} onStart={() => navigate("/theory/review")} />
                {notes.length > 0 && (
                  <TopicMastery
                    {...mastery}
                    onSelect={(next) => {
                      setTopic(next);
                      setStatus("active");
                      setTab("notes");
                      window.scrollTo({ top: 0 });
                    }}
                  />
                )}
              </div>
            )}

            {tab === "notes" && (
              <>
                <div role="group" aria-label="상태" className="flex flex-wrap gap-1.5 mt-4">
                  {STATUS_OPTIONS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={status === value}
                      onClick={() => setStatus(value)}
                      className={cn(
                        "relative h-9 px-3.5 text-sm font-medium rounded-full border transition-colors before:absolute before:-inset-y-1.5 before:inset-x-0",
                        status === value ? "border-transparent bg-brand-soft text-brand-ink font-semibold" : "border-border bg-surface text-textSecondary hover:text-text",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                  {topic && (
                    <button
                      type="button"
                      onClick={() => setTopic("")}
                      aria-label={`${topic} 주제 해제`}
                      className="h-9 px-3.5 text-sm font-semibold rounded-full bg-brand-soft text-brand-ink"
                    >
                      {topic} ✕
                    </button>
                  )}
                </div>
                {topic && topicCount > 0 && (
                  <AppButton size="lg" className="w-full sm:w-auto mt-4" onClick={() => navigate(`/theory/review?topic=${encodeURIComponent(topic)}`)}>
                    {topic} {topicCount}문제 풀기
                  </AppButton>
                )}
                {groups.length === 0 ? (
                  <p className="py-12 text-center text-sm text-textSecondary">조건에 맞는 문제가 없어요.</p>
                ) : (
                  groups.map((group) => (
                    <section key={group.label} aria-label={group.label} className="mt-6">
                      <h3 className="px-1 text-base font-bold text-text">
                        {group.label} <span className="font-semibold text-primary tabular-nums">{group.notes.length}</span>
                      </h3>
                      <ul className="mt-2 bg-surface rounded-lg shadow-card overflow-hidden divide-y divide-border list-none">
                        {group.notes.map((note) => (
                          <ExamNoteRow key={note.id} note={note} onDelete={() => setDeleteId(note.id)} />
                        ))}
                      </ul>
                    </section>
                  ))
                )}
              </>
            )}

            {tab === "records" && (
              <>
                <div className="grid lg:grid-cols-2 items-start gap-3 sm:gap-4 mt-4">
                  <div className="flex flex-col min-w-0 gap-3 sm:gap-4">
                    <ExamTrend records={records} />
                    <WeeklyReviews weeks={weeklyReviews} />
                  </div>
                  <TopicAccuracy records={records} />
                </div>
                <h2 className="mt-8 mb-3 text-lg font-bold tracking-tight text-text">
                  본 시험 <span className="text-primary tabular-nums">{records.length}</span>
                </h2>
                <ul className="grid lg:grid-cols-2 items-start gap-3 sm:gap-4 list-none">
                  {records.map((record) => (
                    <ExamRecordCard key={record.id} record={record} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>

      {isImportOpen && <ExamImportDialog onClose={() => setIsImportOpen(false)} onImport={handleImport} />}

      <AppConfirmDialog
        open={deleteId !== null}
        title="이 문제를 삭제할까요?"
        description="복습 기록도 함께 사라져요."
        confirmText="삭제"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}

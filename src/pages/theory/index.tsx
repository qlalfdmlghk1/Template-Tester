import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppSelect } from "@/shared/ui/atoms/AppSelect";
import { AppTabs } from "@/shared/ui/atoms/AppTabs";
import AppConfirmDialog from "@/shared/ui/molecules/AppConfirmDialog/AppConfirmDialog";
import AppFallback from "@/shared/ui/molecules/AppFallback/AppFallback";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { getTodayKey } from "@/shared/lib/date";
import type { ExamImport } from "@/entities/exam-note/model/exam-note.type";
import { getWeakTopics, isDue, isLearned } from "@/features/exam-note/model/schedule";
import { useExamNotes } from "@/features/exam-note/model/useExamNotes";
import { ExamImportDialog } from "@/features/exam-note/ui/ExamImportDialog";
import { ExamNoteCard } from "@/features/exam-note/ui/ExamNoteCard";
import { ExamRecordCard } from "@/features/exam-note/ui/ExamRecordCard";

const STATUS_OPTIONS = [
  { value: "active", label: "익히는 중" },
  { value: "wrong", label: "틀린 문제" },
  { value: "confused", label: "헷갈린 문제" },
  { value: "learned", label: "익힌 문제" },
];

export default function CsNotes() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { notes, records, isLoading, hasError, reload, importExam, removeNote } = useExamNotes();
  const [tab, setTab] = useState<"notes" | "records">("notes");
  const [status, setStatus] = useState("active");
  const [topic, setTopic] = useState("");
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const todayKey = getTodayKey();
  const dueCount = notes.filter((note) => isDue(note, todayKey)).length;
  const weakTopics = getWeakTopics(notes);
  const topicOptions = [...new Set(notes.map((note) => note.topic))].sort().map((name) => ({ value: name, label: name }));
  const visibleNotes = notes
    .filter((note) => {
      if (topic && note.topic !== topic) return false;
      if (status === "learned") return isLearned(note);
      return !isLearned(note) && (status === "active" || note.reason === status);
    })
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate) || a.topic.localeCompare(b.topic));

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

      <div className="max-w-[1400px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader
          compact
          title="CS 오답"
          description="모의고사에서 틀리거나 헷갈린 문제를 모아 잊을 때쯤 다시 풀어요."
          actions={
            <AppButton size="sm" className="ml-auto" onClick={() => setIsImportOpen(true)}>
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
            description="시험지에서 ‘upsolve로 보내기’를 누르고 결과를 가져오세요."
            buttonText="결과 가져오기"
            buttonIcon={null}
            onAction={() => setIsImportOpen(true)}
          />
        )}

        {!isLoading && !hasError && !isEmpty && (
          <>
            <div className="grid lg:grid-cols-[2fr_1fr] gap-3 sm:gap-4">
              <section
                aria-label="오늘 다시 풀 문제"
                className="flex items-center justify-between gap-4 p-5 rounded-lg shadow-card bg-primary text-white"
              >
                <div>
                  <p className="text-sm font-medium">오늘 다시 풀 문제</p>
                  <p className="mt-1 text-4xl leading-none font-bold tracking-tight tabular-nums">
                    {dueCount}
                    <span className="ml-1 text-xl font-semibold">개</span>
                  </p>
                </div>
                {dueCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => navigate("/theory/review")}
                    className="shrink-0 min-h-[48px] px-6 text-base font-semibold rounded-md bg-white text-primary hover:opacity-90 transition-opacity"
                  >
                    풀기
                  </button>
                ) : (
                  <p className="text-sm">오늘은 다 했어요</p>
                )}
              </section>

              <section aria-label="약한 주제" className="p-5 bg-surface border border-border rounded-lg shadow-card">
                <p className="text-sm font-medium text-textSecondary">약한 주제</p>
                {weakTopics.length === 0 ? (
                  <p className="mt-2 text-sm text-text">남은 오답이 없어요.</p>
                ) : (
                  <ol className="flex flex-col gap-1.5 mt-2 list-none">
                    {weakTopics.map(({ name, count }) => (
                      <li key={name} className="flex justify-between text-sm text-text">
                        <span className="font-medium">{name}</span>
                        <span className="text-textSecondary tabular-nums">{count}문제</span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>

            <AppTabs
              className="mt-6"
              ariaLabel="CS 오답 보기"
              items={[
                { value: "notes", label: "오답", count: notes.length },
                { value: "records", label: "시험 기록", count: records.length },
              ]}
              value={tab}
              onChange={setTab}
            />

            {tab === "notes" ? (
              <>
                <div className="grid grid-cols-2 sm:flex gap-2 mt-4">
                  <AppSelect
                    ariaLabel="상태"
                    options={STATUS_OPTIONS}
                    value={status}
                    onChange={(value) => setStatus(value as string)}
                    className="sm:w-44"
                  />
                  <AppSelect
                    ariaLabel="주제"
                    options={[{ value: "all", label: "모든 주제" }, ...topicOptions]}
                    value={topic || "all"}
                    onChange={(value) => setTopic(value === "all" ? "" : (value as string))}
                    className="sm:w-44"
                  />
                </div>
                {visibleNotes.length === 0 ? (
                  <p className="py-12 text-center text-sm text-textSecondary">조건에 맞는 문제가 없어요.</p>
                ) : (
                  <ul className="grid lg:grid-cols-2 items-start gap-3 mt-4 list-none">
                    {visibleNotes.map((note) => (
                      <ExamNoteCard key={note.id} note={note} todayKey={todayKey} onDelete={() => setDeleteId(note.id)} />
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <ul className="grid lg:grid-cols-2 items-start gap-3 mt-4 list-none">
                {records.map((record) => (
                  <ExamRecordCard key={record.id} record={record} />
                ))}
              </ul>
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

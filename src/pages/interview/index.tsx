import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppTabs } from "@/shared/ui/atoms/AppTabs";
import { useTabParam } from "@/shared/lib/useTabParam";
import AppFallback from "@/shared/ui/molecules/AppFallback/AppFallback";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { getStudyDateKey, getWeekday } from "@/shared/lib/date";
import { getUpcomingInterview } from "@/entities/company/model/interview";
import { useCompanies } from "@/entities/company/model/useCompanies";
import type { AnswerResult, InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";
import type { AnswerRepo } from "@/entities/interview-answer/api/answerRepo.api";
import { useAnswerRepo } from "@/entities/interview-answer/model/useAnswerRepo";
import { addVersion, replaceVersionText } from "@/entities/interview-answer/model/answerVersion";
import type { AnswerView } from "@/entities/interview-answer/model/answerVersion";
import { carryHighlights, formatHighlights } from "@/entities/interview-answer/model/highlight";
import type { Highlight } from "@/entities/interview-answer/model/highlight";
import { useAnswerViews } from "@/entities/interview-answer/model/useAnswerViews";
import { useInterviewAnswers } from "@/entities/interview-answer/model/useInterviewAnswers";
import { getEditPatch, getPracticeQueue, getWeeklyAnswers, isReviewed } from "@/features/interview/model/practice";
import { AddVersionDialog } from "@/features/interview/ui/AddVersionDialog";
import { AnswerRepoDialog } from "@/features/interview/ui/AnswerRepoDialog";
import { AnswerList } from "@/features/interview/ui/AnswerList";
import { AnswerRow } from "@/features/interview/ui/AnswerRow";
import { CompanyAnswers } from "@/features/interview/ui/CompanyAnswers";
import { PracticeCard } from "@/features/interview/ui/PracticeCard";
import { RepoStatus } from "@/features/interview/ui/RepoStatus";
import { TargetSelect } from "@/features/interview/ui/TargetSelect";
import { WeekPanel } from "@/features/interview/ui/WeekPanel";

const TABS = ["week", "practice", "answers"] as const;

export default function InterviewPractice() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const { answers, isLoading, hasError, reload, updateAnswer, applyChanges } = useInterviewAnswers();
  const { repo, isRepoLoading, isSyncing, pulledAt, error: syncError, sync, connect, disconnect, editAnswer } = useAnswerRepo({ answers, isReady: !isLoading && !hasError, updateAnswer, applyChanges });
  const { targets, target, changeTarget, pickVersion, toView } = useAnswerViews(answers);
  const { companies } = useCompanies();
  const [addingItem, setAddingItem] = useState<AnswerView | null>(null);
  const todayKey = getStudyDateKey(new Date());
  const isWeekend = [0, 6].includes(getWeekday(todayKey));
  // 평일에는 눈으로 보며 다듬고, 주말에는 소리 내어 연습한다
  // 이동할 때 볼 질문으로 들어오면 요일과 상관없이 읽는 화면을 연다
  const readId = searchParams.get("read");
  const [tab, setTab] = useTabParam(TABS, readId === null && (isWeekend || searchParams.has("q")) ? "practice" : "week");
  const [currentId, setCurrentId] = useState<string | null>(searchParams.get("q"));
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [isRepoOpen, setIsRepoOpen] = useState(false);
  // 질문을 넘겨도 이어지지만 화면을 새로 열면 꺼진다. 클로바노트 녹음을 모르고 끊지 않게 한다
  const [isRecording, setIsRecording] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const interview = getUpcomingInterview(companies, todayKey);
  const queue = getPracticeQueue(answers, todayKey, interview !== null);
  const weekly = getWeeklyAnswers(answers, todayKey, interview !== null);
  const companyAnswers = <CompanyAnswers items={answers.filter((item) => item.isPerCompany)} interview={interview} />;
  const firstUnreadId = weekly.find((item) => !isReviewed(item, todayKey))?.id;
  const waiting = queue.filter((item) => !skippedIds.includes(item.id));
  const current = queue.find((item) => item.id === currentId) ?? waiting[0] ?? queue[0];
  const queueIds = new Set(queue.map((item) => item.id));

  const handleConnect = async (next: AnswerRepo) => {
    await connect(next);
    setIsRepoOpen(false);
    showToast("레포와 연결했어요.", "success");
  };

  const handleDisconnect = async () => {
    await disconnect();
    setIsRepoOpen(false);
  };

  const handleFinish = async (item: InterviewAnswer, result: AnswerResult) => {
    setIsSaving(true);
    try {
      await updateAnswer(item.id, { practicedOn: todayKey, result });
      setCurrentId(null);
      window.scrollTo({ top: 0 });
    } catch (error) {
      console.error("면접 연습 저장 실패:", error);
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = (item: InterviewAnswer) => {
    setCurrentId(null);
    // 다 넘겼으면 처음부터 다시 보여준다
    setSkippedIds((prev) => (waiting.length <= 1 ? [item.id] : [...prev, item.id]));
  };

  const handleReview = async (item: InterviewAnswer, isRead: boolean) => {
    try {
      await updateAnswer(item.id, { reviewedOn: isRead ? todayKey : null });
    } catch (error) {
      console.error("면접 답변 확인 저장 실패:", error);
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    }
  };

  const handleEdit = async ({ source, version, answer: shown, highlights }: AnswerView, answer: string) => {
    try {
      const marked = formatHighlights(answer, carryHighlights(shown, highlights, answer));
      await editAnswer(source, getEditPatch(source, replaceVersionText(source.answer, version, marked)));
    } catch (error) {
      console.error("면접 답변 저장 실패:", error);
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
      throw error;
    }
  };

  const handleHighlight = async ({ source, version, answer }: AnswerView, highlights: Highlight[]) => {
    try {
      await editAnswer(source, getEditPatch(source, replaceVersionText(source.answer, version, formatHighlights(answer, highlights))));
    } catch (error) {
      console.error("형광펜 저장 실패:", error);
      showToast("형광펜을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
      throw error;
    }
  };

  const handleAddVersion = async ({ source }: AnswerView, name: string, text: string) => {
    try {
      await editAnswer(source, getEditPatch(source, addVersion(source.answer, name, text)));
      pickVersion(source.id, name);
      setAddingItem(null);
      showToast(`${name} 답변을 추가했어요.`, "success");
    } catch (error) {
      console.error("회사별 답변 저장 실패:", error);
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
      throw error;
    }
  };

  const handleTargetChange = (next: string | null) =>
    changeTarget(next).catch((error) => {
      console.error("준비하는 회사 저장 실패:", error);
      showToast("저장하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    });

  const versionActions = { onPick: (item: AnswerView, name: string) => pickVersion(item.id, name), onAdd: setAddingItem, onHighlight: handleHighlight };

  const handlePracticeEdit = async (item: AnswerView, answer: string) => {
    // 답변을 적으면 순서가 바뀔 수 있어, 연습하던 질문을 붙잡아 둔다
    setCurrentId(item.id);
    setIsSaving(true);
    try {
      await handleEdit(item, answer);
    } finally {
      setIsSaving(false);
    }
  };

  const unsyncedCount = answers.filter((item) => item.isUnsynced).length;
  const repoAction =
    !isRepoLoading &&
    (repo ? (
      <RepoStatus isSyncing={isSyncing} hasProblem={syncError !== null || unsyncedCount > 0} pulledAt={pulledAt} onSync={() => sync(repo).catch(() => undefined)} onOpenSettings={() => setIsRepoOpen(true)} />
    ) : (
      <AppButton variant="outline" onClick={() => setIsRepoOpen(true)}>
        레포 연결하기
      </AppButton>
    ));

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader title="면접" description="준비한 답변을 소리 내어 연습하고, 어색하면 바로 수정해요." actions={repoAction} />

        {!repo && !isRepoLoading && !isLoading && !hasError && answers.length > 0 && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 mb-4 px-4 py-3 text-sm rounded-md bg-brand-soft text-text">
            <p className="min-w-0">GitHub 레포 연결이 끊겨 있어요. 레포에서 고친 답변이 여기에 안 보여요.</p>
            <AppButton size="sm" onClick={() => setIsRepoOpen(true)}>
              다시 연결하기
            </AppButton>
          </div>
        )}
        {!isSyncing && (syncError || (repo && unsyncedCount > 0)) && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 mb-4 px-4 py-3 text-sm rounded-md bg-brand-soft text-text">
            <p className="min-w-0">
              {syncError ?? `아직 GitHub에 보내지 못한 답변이 ${unsyncedCount}개 있어요.`}
            </p>
            {repo && (
              <AppButton size="sm" variant="outline" onClick={() => sync(repo).catch(() => undefined)}>
                다시 맞추기
              </AppButton>
            )}
          </div>
        )}

        {isLoading && <p className="py-12 text-center text-textSecondary">불러오는 중...</p>}
        {!isLoading && hasError && <AppFallback type="error" onAction={reload} />}
        {!isLoading && !hasError && answers.length === 0 && (
          <AppFallback type="empty" title="아직 담은 답변이 없어요" description="면접 답변을 모아 둔 GitHub 레포를 연결해 주세요." buttonText="레포 연결하기" buttonIcon={null} onAction={() => setIsRepoOpen(true)} />
        )}

        {!isLoading && !hasError && answers.length > 0 && (
          <>
            <TargetSelect targets={targets} value={target} onChange={handleTargetChange} />
            <AppTabs
              ariaLabel="면접 보기"
              items={[
                { value: "week", label: "이번 주 질문" },
                { value: "practice", label: "연습" },
                { value: "answers", label: "내 답변", count: answers.length },
              ]}
              value={tab}
              onChange={setTab}
            />

            {tab === "week" && (
              <div className="grid items-start gap-4 mt-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
                <ul className="overflow-hidden bg-surface rounded-lg shadow-card divide-y divide-border list-none">
                  {weekly.map(toView).map((item) => (
                    <AnswerRow
                      key={item.id}
                      item={item}
                      versionActions={versionActions}
                      defaultOpen={item.id === (weekly.some(({ id }) => id === readId) ? readId : firstUnreadId)}
                      isReviewed={isReviewed(item, todayKey)}
                      onReview={(isRead) => handleReview(item, isRead)}
                      onSave={(answer) => handleEdit(item, answer)}
                    />
                  ))}
                </ul>
                <div className="contents lg:flex lg:flex-col lg:gap-4">
                  <WeekPanel items={weekly} doneLabel="확인 완료" isDone={(item) => isReviewed(item, todayKey)} guide="하루에 하나씩 읽고 어색한 곳을 수정해 두면, 주말에 소리 내어 연습해요." />
                  {companyAnswers}
                </div>
              </div>
            )}

            {tab === "practice" && (
              <div className="grid items-start gap-4 mt-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
                {current ? (
                  <PracticeCard key={current.id} item={toView(current)} onHighlight={handleHighlight} onPickVersion={(name) => pickVersion(current.id, name)} isSaving={isSaving} isRecording={isRecording} onRecordingChange={setIsRecording} onEdit={(answer) => handlePracticeEdit(toView(current), answer)} onFinish={(result) => handleFinish(current, result)} onSkip={() => handleSkip(current)} />
                ) : (
                  <p className="py-12 text-center text-textSecondary">이번 주 연습을 모두 완료했어요!</p>
                )}
                <div className="flex flex-col gap-4">
                  <WeekPanel
                    items={weekly}
                    doneLabel="연습 완료"
                    isDone={(item) => !queueIds.has(item.id)}
                    currentId={current?.id}
                    guide="토요일과 일요일에 두 개씩, 하나에 20분이면 돼요."
                    onSelect={isSaving ? () => undefined : (item) => setCurrentId(item.id)}
                  />
                  {companyAnswers}
                </div>
              </div>
            )}

            {tab === "answers" && <AnswerList answers={answers} toView={toView} versionActions={versionActions} onSave={handleEdit} />}
          </>
        )}
      </div>
      {addingItem && <AddVersionDialog item={addingItem} onClose={() => setAddingItem(null)} onAdd={(name, text) => handleAddVersion(addingItem, name, text)} />}
      {isRepoOpen && <AnswerRepoDialog repo={repo} onClose={() => setIsRepoOpen(false)} onConnect={handleConnect} onDisconnect={handleDisconnect} />}
    </div>
  );
}

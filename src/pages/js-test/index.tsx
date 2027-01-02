import { useState } from "react";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";
import { AppTabs } from "@/shared/ui/atoms/AppTabs";
import { AppConfirmDialog } from "@/shared/ui/molecules/AppConfirmDialog";
import { useToast } from "@/shared/ui/molecules/AppToast";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import { getStudyDateKey } from "@/shared/lib/date";
import { JS_IDS, getJsItem } from "@/entities/js-test/model/items";
import { JS_TOPICS } from "@/entities/js-test/model/topics";
import {
  FOCUS_PER_DAY,
  addJsAnswer,
  answerFocus,
  createJsTest,
  finishAdded,
  finishJsRun,
  getCheckIds,
  getCorrectCount,
  getFocusDoneCount,
  getFocusIds,
  getAnsweredCount,
  getJsStage,
  getRetestLeftIds,
  getUnsolvedIds,
  getWeakIds,
  openWarmup,
  passNote,
  startFocus,
  startRetest,
  startReview,
  startTopicFocus,
  submitJsAnswer,
  toggleHard,
} from "@/entities/js-test/model/jsTest";
import type { JsRunKind } from "@/entities/js-test/model/jsTest";
import type { JsResult, JsRun, JsTest as JsTestState } from "@/entities/js-test/model/js-test.type";
import { importSheetResult } from "@/entities/js-test/model/importResult";
import { useJsTest } from "@/entities/js-test/model/useJsTest";
import { FocusRunner } from "@/features/js-test/ui/FocusRunner";
import { ImportResultDialog } from "@/features/js-test/ui/ImportResultDialog";
import { KeyBook } from "@/features/js-test/ui/KeyBook";
import { NoteStudy } from "@/features/js-test/ui/NoteStudy";
import { QuestionRunner } from "@/features/js-test/ui/QuestionRunner";
import { TestResult } from "@/features/js-test/ui/TestResult";

type Tab = "test" | "note" | "retest" | "warmup" | "book";

const TABS: { value: Tab; label: string }[] = [
  { value: "test", label: "진단평가" },
  { value: "note", label: "약점 노트" },
  { value: "retest", label: "재시험" },
  { value: "warmup", label: "훈련" },
  { value: "book", label: "암기장" },
];

function Notice({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  return (
    <section className="p-6 sm:p-8 text-center bg-surface rounded-lg shadow-card">
      <h2 className="text-lg font-bold text-text">{title}</h2>
      <p className="mt-1 text-base text-textSecondary">{detail}</p>
      {children && <ActionBar className="mt-5">{children}</ActionBar>}
    </section>
  );
}

export default function JsTest() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { state, isLoading, hasError, update } = useJsTest();
  const [isRestarting, setIsRestarting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  /** 지금 따로 풀고 있는, 나중에 더한 문제 */
  const [addingIds, setAddingIds] = useState<string[] | null>(null);

  /** 방금 훈련을 다 마친 유형 */
  const [finishedTopic, setFinishedTopic] = useState<number | null>(null);

  const stage = getJsStage(state);
  const picked = TABS.find(({ value }) => value === searchParams.get("tab"))?.value;
  const tab: Tab = picked ?? (stage === "done" ? "warmup" : stage);
  const setTab = (next: Tab, topic?: number) => {
    setSearchParams({ tab: next, ...(topic !== undefined && { topic: String(topic) }) }, { replace: true });
    window.scrollTo({ top: 0 });
  };

  const today = () => getStudyDateKey(new Date());
  const save = (change: (prev: JsTestState) => JsTestState) =>
    update((prev) => change(prev ?? createJsTest(JS_IDS))).catch((error) => {
      console.error("JS 문법 기록 저장 실패:", error);
      showToast("저장하지 못했어요. 인터넷을 확인해 주세요.", "error");
    });

  const focusOn = (id: string) => {
    setFinishedTopic(null);
    save((prev) => ({ ...startFocus(prev, id), review: null }));
    setTab("warmup");
  };

  const review = (ids: string[]) => {
    setFinishedTopic(null);
    save((prev) => startReview(prev, ids));
    setTab("warmup");
  };
  const closeReview = () => save((prev) => ({ ...prev, review: null }));

  const focusOnTopic = (ids: string[]) => {
    setFinishedTopic(null);
    save((prev) => ({ ...startTopicFocus(prev, ids), review: null }));
    setTab("warmup");
  };

  const unsolvedIds = state ? getUnsolvedIds(state, JS_IDS) : [];
  const noteTopic = searchParams.get("topic");
  const toggleFlag = (id: string) => save((prev) => ({ ...prev, flags: prev.flags.includes(id) ? prev.flags.filter((item) => item !== id) : [...prev.flags, id] }));

  const renderRunner = (kind: JsRunKind, title: string, run: JsRun) => (
    <QuestionRunner
      key={`${kind}-${run.ids.join()}`}
      title={title}
      run={run}
      {...(kind === "test" && {
        flags: state?.flags,
        onToggleFlag: toggleFlag,
      })}
      onSubmit={(id: string, answer: string, result: JsResult) => save((prev) => submitJsAnswer(prev, kind, id, answer, result, today()))}
      onFinish={() => {
        save((prev) => finishJsRun(prev, kind, today()));
        // 다음 차례로 넘어가지 않고 방금 본 시험의 결과를 보여준다
        setTab(kind === "review" ? "warmup" : kind);
      }}
    />
  );

  const needsTest = (
    <Notice title="진단평가를 먼저 응시해 주세요" detail="틀리거나 헷갈린 문법만 여기에 모여요.">
      <AppButton size="lg" onClick={() => setTab("test")}>진단평가 응시</AppButton>
    </Notice>
  );

  const renderImportButton = (variant: "outline" | "ghost") => (
    <AppButton size="lg" variant={variant} color="gray" onClick={() => setIsImporting(true)}>
      시험지 결과 가져오기
    </AppButton>
  );

  const renderTest = () => {
    if (!state) {
      return (
        <Notice title={`기본 문법 ${JS_IDS.length}문제`} detail="쓴 코드를 실제로 실행해서 채점해요. 모범 답안과 달라도 결과가 맞으면 정답이에요. 3분 넘게 막히면 모르겠어요를 누르고, 중간에 나가도 이어서 풀 수 있어요.">
          {renderImportButton("outline")}
          <AppButton size="lg" onClick={() => save((prev) => prev)}>진단평가 시작</AppButton>
        </Notice>
      );
    }
    if (!state.test.isFinished) {
      return (
        <>
          {renderRunner("test", "JS 문법 진단평가", state.test)}
          <div className="flex justify-center mt-4">{renderImportButton("ghost")}</div>
        </>
      );
    }
    if (addingIds) {
      return (
        <QuestionRunner
          title="안 푼 문제"
          run={{ ...state.test, ids: addingIds, isFinished: false }}
          flags={state.flags}
          onToggleFlag={toggleFlag}
          onSubmit={(id, answer, result) => save((prev) => addJsAnswer(prev, id, answer, result, today()))}
          onFinish={() => {
            save((prev) => finishAdded(prev, addingIds));
            setAddingIds(null);
            window.scrollTo({ top: 0 });
          }}
        />
      );
    }
    return <TestResult state={state} today={today()} unsolvedCount={unsolvedIds.length} onSolveAdded={() => setAddingIds(unsolvedIds)} onOpenNote={(topic) => setTab("note", topic)} onFocusTopic={focusOnTopic} onReview={review} onStudy={() => setTab("note")} onRestart={() => setIsRestarting(true)} />;
  };

  const renderNote = () => {
    if (!state?.test.isFinished) return needsTest;
    if (getWeakIds(state).length === 0) return <Notice title="외울 게 없어요" detail="틀린 문제도, 헷갈린 문제도 없었어요." />;
    // 새로 진단하면 처음부터 다시 고른다
    return <NoteStudy key={state.history.length} state={state} topic={noteTopic === null ? undefined : Number(noteTopic)} onPass={(id) => save((prev) => passNote(prev, id, today()))} onToggleHard={(id) => save((prev) => toggleHard(prev, id))} onFocus={focusOn} onRetest={() => setTab("retest")} />;
  };

  const renderRetest = () => {
    if (!state?.test.isFinished) return needsTest;
    const { retest } = state;
    if (retest && !retest.isFinished) return renderRunner("retest", "JS 문법 재시험", retest);
    if (retest) {
      const left = getRetestLeftIds(state).length;
      if (left === 0) return <Notice title="전부 통과했어요!" detail="이제 코테를 시작하기 전에 5문제씩 몸을 풀어요." />;
      return (
        <Notice title={`${left}개가 남았어요`} detail="남은 문법은 훈련에서 하나씩 외워요. 지금 한 번 더 풀어도 돼요.">
          <AppButton size="lg" onClick={() => save(startRetest)}>남은 것만 다시 풀기</AppButton>
        </Notice>
      );
    }
    const count = getWeakIds(state).length;
    if (count === 0) return <Notice title="재시험이 필요 없어요" detail="모든 문법을 자신 있게 맞혔어요." />;
    return (
      <Notice title={`재시험 ${count}문제`} detail="틀린 문법을 조건이 다른 새 문제로 내요.">
        <AppButton size="lg" onClick={() => save(startRetest)}>재시험 시작</AppButton>
      </Notice>
    );
  };

  const renderTraining = () => {
    if (state?.review && !state.review.isFinished) {
      return (
        <>
          {renderRunner("review", "잊기 전에 다시 보기", state.review)}
          <div className="flex justify-center mt-4">
            <AppButton variant="ghost" color="gray" onClick={closeReview}>
              그만하기
            </AppButton>
          </div>
        </>
      );
    }
    if (state?.review) {
      const correct = getCorrectCount(state.review);
      const missed = state.review.ids.length - correct;
      return (
        <Notice title={missed === 0 ? "하나도 안 잊었어요!" : correct === 0 ? `${missed}개를 잊었어요` : `${correct}개는 기억하고, ${missed}개는 잊었어요`} detail={missed === 0 ? "다음에는 더 오래 있다가 물어볼게요." : "잊은 것은 블록이 비었어요. 그 유형을 훈련해서 다시 채워요."}>
          <AppButton size="lg"
            onClick={() => {
              closeReview();
              setTab("test");
            }}
          >
            유형별 성취도 보기
          </AppButton>
        </Notice>
      );
    }
    const focusItem = state?.focus && getJsItem(state.focus.id);
    if (state?.focus && focusItem) {
      return (
        <FocusRunner
          key={focusItem.id}
          item={focusItem}
          focus={state.focus}
          onAnswer={(isCorrect) => {
            if (state.focus?.queue && !answerFocus(state, isCorrect, today()).focus) setFinishedTopic(focusItem.topic);
            save((prev) => answerFocus(prev, isCorrect, today()));
          }}
          onStop={() => save((prev) => ({ ...prev, focus: null }))}
        />
      );
    }
    if (finishedTopic !== null) {
      return (
        <Notice title={`${JS_TOPICS[finishedTopic]} 집중 훈련 완료!`} detail="내일 한 번 더 나와요. 그때도 맞히면 정말 외운 거예요.">
          <AppButton size="lg" variant="outline" color="gray" onClick={() => setFinishedTopic(null)}>
            오늘의 훈련 보기
          </AppButton>
          <AppButton size="lg" onClick={() => setTab("test")}>유형별 성취도 보기</AppButton>
        </Notice>
      );
    }
    const warmup = state?.warmup?.dateKey === today() ? state.warmup : null;
    const doneCount = state ? getFocusDoneCount(state, today()) : 0;
    if (!state?.test.isFinished) {
      return doneCount > 0 ? <Notice title="집중 훈련 통과!" detail="다음 문법은 암기장에서 골라요. 진단평가를 보면 취약한 문법을 알아서 골라 줘요." /> : needsTest;
    }
    if (warmup && !warmup.isFinished) return renderRunner("warmup", "오늘의 문제", warmup);

    const openToday = () => save((prev) => openWarmup(prev, JS_IDS, today()));
    const focusIds = getFocusIds(state).filter((id) => getJsItem(id));
    const checkCount = getCheckIds(state, today()).length;
    if (!warmup && focusIds.length > 0 && checkCount > 0) {
      return (
        <Notice title={`훈련한 문법 확인 ${checkCount}문제`} detail="하루 지나고도 기억나는지 봐요. 틀리면 다시 훈련해요.">
          <AppButton size="lg" onClick={openToday}>확인 시작</AppButton>
        </Notice>
      );
    }
    const warmupResult = warmup ? `오늘 ${warmup.ids.length}문제 중 ${getCorrectCount(warmup)}문제 맞았어요. ` : "";
    if (focusIds.length > 0) {
      const isEnough = doneCount >= FOCUS_PER_DAY;
      return (
        <Notice
          title={isEnough ? `오늘 집중 훈련 ${doneCount}개 완료!` : `집중 훈련할 문법 ${focusIds.length}개`}
          detail={`${warmupResult}${isEnough ? `남은 ${focusIds.length}개는 내일 해도 돼요. 이제 코테를 시작해요.` : `다시 보려고 표시했거나 두 번 이상 틀린 문법이에요. 하루에 ${FOCUS_PER_DAY}개씩만 해요.`}`}
        >
          <AppButton size="lg" {...(isEnough && { variant: "outline", color: "gray" })} onClick={() => focusOn(focusIds[0])}>
            {isEnough ? "하나 더 하기" : "집중 훈련 시작"}
          </AppButton>
        </Notice>
      );
    }
    if (warmup) return <Notice title="오늘의 훈련 완료!" detail={`${warmupResult}이제 코테를 시작해요.`} />;
    if (doneCount > 0) {
      return (
        <Notice title="오늘의 훈련 완료!" detail={`집중 훈련을 ${doneCount}개 통과했어요. 내일 한 번 더 확인해요.`}>
          <AppButton size="lg" variant="outline" color="gray" onClick={openToday}>
            5문제 더 풀기
          </AppButton>
        </Notice>
      );
    }
    return (
      <Notice title="오늘의 5문제" detail="자주 틀린 문법부터 나와요. 숫자와 조건은 매번 바뀌어요.">
        <AppButton size="lg" onClick={openToday}>몸풀기 시작</AppButton>
      </Notice>
    );
  };

  const views: Record<Tab, () => ReactNode> = { test: renderTest, note: renderNote, retest: renderRetest, warmup: renderTraining, book: () => <KeyBook unsolvedIds={unsolvedIds} onFocus={focusOn} /> };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="max-w-[800px] mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <PageHeader title="JS 문법" description="코테에 필요한 기본 문법을 진단하고, 취약한 것만 외워요." />
        {isLoading && <p className="p-5 text-base bg-surface rounded-lg shadow-card text-textSecondary">불러오는 중...</p>}
        {hasError && (
          <p role="alert" className="p-5 text-base bg-surface rounded-lg shadow-card text-error">
            기록을 불러오지 못했어요. 새로고침해 주세요.
          </p>
        )}
        {!isLoading && !hasError && (
          <>
            <AppTabs ariaLabel="JS 문법 보기" items={TABS} value={tab} onChange={(next) => setTab(next)} className="mb-4" />
            {views[tab]()}
          </>
        )}
      </div>

      {isImporting && (
        <ImportResultDialog
          answeredCount={state ? getAnsweredCount(state.test) : 0}
          onImport={(result) => {
            save((prev) => importSheetResult(prev, result, today()));
            setIsImporting(false);
            setTab("test");
          }}
          onClose={() => setIsImporting(false)}
        />
      )}
      <AppConfirmDialog
        open={isRestarting}
        title="진단평가를 다시 볼까요?"
        description="지금 답안과 약점 노트가 비워지고, 같은 문법을 다른 문제로 처음부터 풀어요. 성적 기록은 남아요."
        confirmText="다시 응시"
        onConfirm={() => {
          save((prev) => createJsTest(JS_IDS, prev));
          setIsRestarting(false);
        }}
        onCancel={() => setIsRestarting(false)}
      />
    </div>
  );
}

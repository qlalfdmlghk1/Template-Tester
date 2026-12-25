import { useParams, useNavigate } from "react-router-dom";
import { AppIconTile } from "@/shared/ui/atoms/AppIconTile";
import Navbar from "@/widgets/Navbar/Navbar";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import CodeEditor from "@/shared/ui/molecules/CodeEditor/CodeEditor";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { useStudy } from "@/entities/template/model/useStudy";

export default function StudyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    template,
    isLoading,
    studyMode,
    displayCode,
    totalLines,
    visibleLineCount,
    showAllCode,
    hideAllCode,
    startHintMode,
    showNextLine,
    showPrevLine,
    prevTemplate,
    nextTemplate,
  } = useStudy(id);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
          <div className="text-center py-12 text-textSecondary">불러오는 중...</div>
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
          <div className="text-center py-12">
            <p className="text-textSecondary mb-4">템플릿을 찾을 수 없어요.</p>
            <AppButton variant="solid" onClick={() => navigate("/templates/my")}>
              내 템플릿으로 돌아가기
            </AppButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader
          title={template.title}
          description={template.description}
          back={{ label: "내 템플릿", onClick: () => navigate("/templates/my") }}
        />

        {/* 학습 모드 컨트롤 */}
        <div className="bg-surface p-4 rounded-lg shadow-card mb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              <AppButton variant={studyMode === "hidden" ? "solid" : "outline"} size="sm" onClick={hideAllCode}>
                코드 숨기기
              </AppButton>
              <AppButton variant={studyMode === "visible" ? "solid" : "outline"} size="sm" onClick={showAllCode}>
                전체 보기
              </AppButton>
              <AppButton variant={studyMode === "hint" ? "solid" : "outline"} size="sm" onClick={startHintMode}>
                한 줄씩 보기
              </AppButton>
            </div>

            {studyMode === "hint" && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-textSecondary">
                  {visibleLineCount} / {totalLines} 줄
                </span>
                <AppButton variant="outline" size="xs" onClick={showPrevLine} disabled={visibleLineCount <= 0}>
                  이전 줄
                </AppButton>
                <AppButton variant="outline" size="xs" onClick={showNextLine} disabled={visibleLineCount >= totalLines}>
                  다음 줄
                </AppButton>
              </div>
            )}
          </div>
        </div>

        {/* 코드 에디터 */}
        {studyMode === "hidden" ? (
          <div className="rounded-lg shadow-card overflow-hidden bg-surface py-14">
            <div className="text-center">
              <AppIconTile name="lock-closed" className="mb-3" />
              <p className="text-base font-bold text-text m-0">코드를 숨겼어요</p>
              <p className="text-sm text-textSecondary mt-1 m-0">먼저 떠올려 보고, 막히면 한 줄씩 열어 보세요.</p>
            </div>
          </div>
        ) : (
          <CodeEditor
            value={displayCode}
            onChange={() => {}}
            language="python"
            readOnly
            height={`${Math.max(200, Math.min(totalLines * 22, 600))}px`}
          />
        )}

        {/* 이전/다음 템플릿 네비게이션 */}
        <div className="flex justify-between items-center mt-6">
          <div>
            {prevTemplate && (
              <AppButton variant="ghost" size="sm" onClick={() => navigate(`/study/${prevTemplate.id}`)}>
                ← {prevTemplate.title}
              </AppButton>
            )}
          </div>
          <div>
            {nextTemplate && (
              <AppButton variant="ghost" size="sm" onClick={() => navigate(`/study/${nextTemplate.id}`)}>
                {nextTemplate.title} →
              </AppButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

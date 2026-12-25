import { useNavigate } from "react-router-dom";
import { AppIconTile } from "@/shared/ui/atoms/AppIconTile";
import Navbar from "@/widgets/Navbar/Navbar";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import CodeEditor from "@/shared/ui/molecules/CodeEditor/CodeEditor";
import GradingResult from "@/features/grading/ui/GradingResult";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppSelect from "@/shared/ui/atoms/AppSelect/AppSelect";
import { useGrading } from "@/features/grading/model/useGrading";
import type { Category } from "@/entities/template/model/template.type";

const categories: { value: Category; label: string }[] = [
  { value: "algorithm", label: "알고리즘" },
  { value: "english", label: "영어" },
  { value: "cs", label: "CS" },
  { value: "interview", label: "면접 대비" },
];

export default function TemplateTesterPage() {
  const navigate = useNavigate();
  const {
    currentCategory,
    templates,
    selectedTemplateId,
    selectedTemplate,
    userCode,
    setUserCode,
    gradingResult,
    handleCategoryChange,
    handleTemplateChange,
    handleGrade,
    handleReset,
  } = useGrading();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader title="템플릿" description="외워 둘 코드를 골라 손으로 쳐 보세요." />

        <div className="bg-surface p-4 sm:p-6 rounded-lg shadow-card mb-4 sm:mb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-4">
            <div className="flex flex-col gap-2">
              <label id="template-page-category-label" htmlFor="template-page-category" className="text-sm font-semibold text-text">
                카테고리
              </label>
              <AppSelect
                id="template-page-category"
                ariaLabelledby="template-page-category-label"
                value={currentCategory}
                onChange={(value) => handleCategoryChange(value as Category)}
                options={categories.map((cat) => ({
                  value: cat.value,
                  label: cat.label,
                }))}
                placeholder="카테고리 선택"
                size="lg"
                width="100%"
                className="sm:!w-[200px]"
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-1 sm:min-w-0">
              <label id="template-page-template-label" htmlFor="template-page-template" className="text-sm font-semibold text-text">
                템플릿
              </label>
              <AppSelect
                id="template-page-template"
                ariaLabelledby="template-page-template-label"
                value={selectedTemplateId}
                onChange={(value) => handleTemplateChange(value as string)}
                options={templates.map((template) => ({
                  value: template.id,
                  label: template.title,
                }))}
                placeholder="템플릿을 선택하세요"
                size="lg"
                width="100%"
              />
            </div>
            <div>
              <AppButton onClick={() => navigate("/templates/register")} variant="outline" size="lg" className="w-full sm:w-auto">
                + 새 템플릿
              </AppButton>
            </div>
          </div>
        </div>

        {selectedTemplate && (
          <div className="bg-surface p-4 sm:p-5 md:p-6 rounded-lg shadow-card mb-6">
            <h3 className="text-lg md:text-xl font-bold tracking-tight text-text mb-1">
              {selectedTemplate.title}
            </h3>
            <p className="text-sm sm:text-base text-textSecondary m-0">{selectedTemplate.description}</p>
          </div>
        )}

        {selectedTemplate && (
          <>
            <div className="mb-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold tracking-tight text-text m-0">코드 입력</h3>
                <div className="flex gap-2">
                  <AppButton onClick={handleReset} variant="outline">
                    초기화
                  </AppButton>
                  <AppButton onClick={handleGrade} variant="solid">
                    채점하기
                  </AppButton>
                </div>
              </div>
              <CodeEditor value={userCode} onChange={setUserCode} language="python" />
            </div>

            {gradingResult && <GradingResult result={gradingResult} />}
          </>
        )}

        {!selectedTemplate && (
          <div className="text-center px-6 py-12 sm:py-16">
            <AppIconTile name="document-text" className="mb-4" />
            <h3 className="text-lg font-bold text-text mb-1">어떤 템플릿을 연습할까요?</h3>
            <p className="text-sm sm:text-base text-textSecondary">
              위에서 카테고리와 템플릿을 고르면 바로 시작할 수 있어요.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

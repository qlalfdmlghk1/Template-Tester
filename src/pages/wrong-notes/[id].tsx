import { useParams } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppChip from "@/shared/ui/atoms/AppChip/AppChip";
import AppSelect from "@/shared/ui/atoms/AppSelect/AppSelect";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import { AppDatePicker } from "@/shared/ui/atoms/AppDatePicker";
import ToggleButtonGroup from "@/shared/ui/atoms/ToggleButtonGroup/ToggleButtonGroup";
import CodeEditor from "@/shared/ui/molecules/CodeEditor/CodeEditor";
import { AppTextarea } from "@/shared/ui/atoms/AppTextarea";
import { AppCheckbox } from "@/shared/ui/atoms/AppCheckbox";
import { useWrongNoteDetail } from "@/entities/wrong-note/model/useWrongNoteDetail";
import { useWrongNoteForm } from "@/entities/wrong-note/model/useWrongNoteForm";
import {
  categoryOptions,
  languageOptions,
  platformOptions,
  resultOptions,
  tagOptions,
  getCategoryLabel,
  getGradeLabel,
  getLanguageLabel,
  getPlatformLabel,
  getResultLabel,
  getTagLabels,
} from "@/shared/lib/options";

export default function WrongNoteDetail() {
  const { id } = useParams<{ id: string }>();
  const {
    note,
    isOwner,
    isLoading,
    isEditMode,
    setIsEditMode,
    handleDelete,
    handleCancel,
    handleSaveSuccess,
    noteToFormData,
  } = useWrongNoteDetail(id);

  const {
    formData,
    isSubmitting,
    handleInputChange,
    handlePlatformChange,
    getGradeOptions,
    handleSubmit,
    setInitialData,
    canAddSolution,
    addSolution,
    removeSolution,
    updateSolution,
  } = useWrongNoteForm({
    initialData: note ? noteToFormData(note) : undefined,
    noteId: note?.id,
    onSuccess: handleSaveSuccess,
  });

  // note가 로드된 후 formData 동기화
  if (note && formData.title === "" && note.title !== "") {
    setInitialData(noteToFormData(note));
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-[1400px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
          <div className="text-center py-12 text-textSecondary">불러오는 중...</div>
        </div>
      </div>
    );
  }

  if (!note) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="max-w-[1400px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
          <div className="text-center py-12">
            <p className="text-textSecondary mb-4">오답노트를 찾을 수 없습니다.</p>
            <AppButton variant="solid" onClick={() => window.history.back()}>
              목록으로 돌아가기
            </AppButton>
          </div>
        </div>
      </div>
    );
  }

  if (isEditMode) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />

        <div className="max-w-[1400px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
          <PageHeader title="오답노트 수정" />

          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-4">
              <div>
                <label htmlFor="wrong-note-title" className="block text-sm font-medium text-text leading-[30px] mb-2">문제 이름</label>
                <AppTextInput
                  id="wrong-note-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  placeholder="예: 두 수의 합, 타겟 넘버 등"
                />
              </div>
              <div>
                <label id="wrong-note-language-label" htmlFor="wrong-note-language" className="block text-sm font-medium text-text leading-[30px] mb-2">언어</label>
                <AppSelect
                  id="wrong-note-language"
                  ariaLabelledby="wrong-note-language-label"
                  options={languageOptions}
                  value={formData.language}
                  onChange={(value) => handleInputChange("language", value as string)}
                  placeholder="언어 선택"
                  fullWidth
                  size="md"
                />
              </div>
            </div>

            <div>
              <label htmlFor="wrong-note-link" className="block text-sm font-medium text-text leading-[30px] mb-2">문제 링크</label>
              <AppTextInput
                id="wrong-note-link"
                type="url"
                value={formData.link}
                onChange={(e) => handleInputChange("link", e.target.value)}
                placeholder="https://programmers.co.kr/..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label id="wrong-note-date-label" htmlFor="wrong-note-date" className="block text-sm font-medium text-text leading-[30px] mb-2">날짜</label>
                <AppDatePicker
                  id="wrong-note-date"
                  ariaLabelledby="wrong-note-date-label"
                  value={formData.date}
                  onChange={(value) => handleInputChange("date", value)}
                />
              </div>
              <div>
                <label id="wrong-note-category-label" htmlFor="wrong-note-category" className="block text-sm font-medium text-text leading-[30px] mb-2">알고리즘</label>
                <AppSelect
                  id="wrong-note-category"
                  ariaLabelledby="wrong-note-category-label"
                  options={categoryOptions}
                  value={formData.category}
                  onChange={(value) => handleInputChange("category", value as string)}
                  placeholder="알고리즘 선택"
                  fullWidth
                />
              </div>
              <div>
                <label id="wrong-note-platform-label" htmlFor="wrong-note-platform" className="block text-sm font-medium text-text leading-[30px] mb-2">플랫폼</label>
                <AppSelect
                  id="wrong-note-platform"
                  ariaLabelledby="wrong-note-platform-label"
                  options={platformOptions}
                  value={formData.platform}
                  onChange={(value) => handlePlatformChange(value as string)}
                  placeholder="플랫폼 선택"
                  fullWidth
                />
              </div>
              <div>
                <label id="wrong-note-grade-label" htmlFor="wrong-note-grade" className="block text-sm font-medium text-text leading-[30px] mb-2">등급</label>
                <AppSelect
                  id="wrong-note-grade"
                  ariaLabelledby="wrong-note-grade-label"
                  options={getGradeOptions()}
                  value={formData.grade}
                  onChange={(value) => handleInputChange("grade", value as string)}
                  placeholder={formData.platform ? "등급 선택" : "플랫폼을 먼저 선택"}
                  disabled={!formData.platform}
                  fullWidth
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row w-full gap-4 sm:justify-between sm:items-start">
              <div className="w-full sm:w-[50%]">
                <p id="wrong-note-result-label" className="block text-sm font-medium text-text leading-[30px] mb-2">제출 결과</p>
                <ToggleButtonGroup
                  ariaLabelledby="wrong-note-result-label"
                  options={resultOptions}
                  value={formData.result}
                  onChange={(value) => handleInputChange("result", value)}
                />
              </div>
              <div className="w-full sm:w-[50%]">
                <p id="wrong-note-tags-label" className="block text-sm font-medium text-text leading-[30px] mb-2">작성 이유 (복수 선택 가능)</p>
                <ToggleButtonGroup
                  ariaLabelledby="wrong-note-tags-label"
                  options={tagOptions}
                  value={formData.tags}
                  onChange={(value) => handleInputChange("tags", value)}
                  multiple
                />
              </div>
            </div>

            <div className="flex w-full flex-col md:flex-row gap-4 md:gap-2">
              <div className="w-full space-y-3">
                <label className="block text-sm font-medium text-text leading-[30px]">내 풀이</label>
                <div className="border border-border rounded-lg p-3 bg-surface">
                  <div className="mb-2">
                    <AppTextInput
                      type="text"
                      size="sm"
                      value={formData.myCodeLabel}
                      onChange={(e) => handleInputChange("myCodeLabel", e.target.value)}
                      placeholder="라벨 (예: 브루트포스, 1차 시도 등)"
                      aria-label="내 풀이 라벨"
                    />
                  </div>
                  <CodeEditor
                    value={formData.myCode}
                    language={formData.language}
                    onChange={(value: string) => handleInputChange("myCode", value)}
                  />
                </div>
              </div>
              <div className="w-full space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-text leading-[30px]">참조한 풀이</label>
                  {canAddSolution && (
                    <button
                      type="button"
                      onClick={addSolution}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary border border-primary rounded-md hover:bg-primary hover:text-white transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      풀이 추가 ({formData.solutions.length}/3)
                    </button>
                  )}
                </div>
                {formData.solutions.map((solution, index) => (
                  <div key={index} className="relative border border-border rounded-lg p-3 bg-surface">
                    <div className="flex items-center gap-2 mb-2">
                      <AppTextInput
                        type="text"
                        size="sm"
                        className="flex-1"
                        value={solution.label}
                        onChange={(e) => updateSolution(index, "label", e.target.value)}
                        placeholder={`풀이 ${index + 1} 라벨 (예: BFS, DP 등)`}
                        aria-label={`풀이 ${index + 1} 라벨`}
                      />
                      {formData.solutions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSolution(index)}
                          className="p-1.5 text-textSecondary hover:text-error transition-colors"
                          title="풀이 삭제"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                    <CodeEditor
                      value={solution.code}
                      language={formData.language}
                      onChange={(value: string) => updateSolution(index, "code", value)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="wrong-note-comment" className="block text-sm font-medium text-text leading-[30px] mb-2">코멘트</label>
              <AppTextarea
                id="wrong-note-comment"
                value={formData.comment}
                onChange={(e) => handleInputChange("comment", e.target.value)}
                placeholder="이 문제에서 배운 점, 주의할 점 등을 기록하세요..."
                rows={4}
                resize="none"
              />
            </div>

            <AppCheckbox
              id="share"
              checked={formData.share}
              onChange={(e) => handleInputChange("share", e.target.checked)}
              label="다른 사용자에게 공유하기"
            />

            <div className="flex justify-end gap-3 pt-4">
              <AppButton
                variant="ghost"
                onClick={() => {
                  setInitialData(noteToFormData(note));
                  handleCancel();
                }}
              >
                취소
              </AppButton>
              <AppButton variant="solid" onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? "저장 중..." : "저장"}
              </AppButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 보기 모드
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-[1400px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader title="오답노트" />

        <div className="mt-4 sm:mt-6 p-4 sm:p-6 bg-surface border border-border rounded-lg shadow-card space-y-6">
          <div className="flex justify-between items-start">
            <div className="flex flex-wrap items-center gap-2">
              <AppChip variant="success">{getCategoryLabel(note.category)}</AppChip>
              <AppChip variant="primary">{getPlatformLabel(note.platform)}</AppChip>
              {note.grade && <AppChip variant="secondary">{getGradeLabel(note.platform, note.grade)}</AppChip>}
              <AppChip
                variant={note.result === "correct" ? "success" : note.result === "timeout" ? "warning" : "error"}
              >
                {getResultLabel(note.result)}
              </AppChip>
              <span className="text-xs text-textSecondary ml-2">{note.date}</span>
            </div>
            {isOwner && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsEditMode(true)}
                  className="p-2 text-textSecondary hover:text-primary transition-colors"
                  title="수정"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                </button>
                <button
                  onClick={handleDelete}
                  className="p-2 text-textSecondary hover:text-error transition-colors"
                  title="삭제"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>

          <div>
            <h2 className="text-xl font-semibold text-text">{note.title || "제목 없음"}</h2>
          </div>

          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-medium text-textSecondary mb-1">문제 링크</h3>
              <a
                href={note.link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline break-all"
              >
                {note.link}
              </a>
            </div>
            {note.language && (
              <div>
                <h3 className="text-sm font-medium text-textSecondary mb-1">언어</h3>
                <AppChip variant="purple">{getLanguageLabel(note.language)}</AppChip>
              </div>
            )}
          </div>

          {note.tags.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-textSecondary mb-2">작성 이유</h3>
              <div className="flex flex-wrap gap-2">
                {getTagLabels(note.tags).map((tag, i) => (
                  <span key={i} className="px-3 py-1 text-sm rounded-full bg-brand-soft text-brand-ink">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {note.comment && (
            <div>
              <h3 className="text-sm font-medium text-textSecondary mb-1">코멘트</h3>
              <p className="text-text whitespace-pre-wrap">{note.comment}</p>
            </div>
          )}
          <div className="flex w-full flex-col md:flex-row gap-4 md:gap-2">
            <div className="w-full space-y-3">
              <label className="block text-sm font-medium text-text leading-[30px]">내 풀이</label>
              <div className="border border-border rounded-lg p-3 bg-surface">
                {note.myCodeLabel && (
                  <div className="mb-2">
                    <span className="inline-block px-2 py-0.5 text-xs font-medium bg-brand-soft text-brand-ink rounded">
                      {note.myCodeLabel}
                    </span>
                  </div>
                )}
                <CodeEditor value={note.myCode} language={note.language} onChange={() => {}} readOnly />
              </div>
            </div>
            {note.solutions.length > 0 && (
              <div className="w-full space-y-3">
                <label className="block text-sm font-medium text-text leading-[30px]">참조한 풀이 ({note.solutions.length}개)</label>
                {note.solutions.map((solution, index) => (
                  <div key={index} className="border border-border rounded-lg p-3 bg-surface">
                    {solution.label && (
                      <div className="mb-2">
                        <span className="inline-block px-2 py-0.5 text-xs font-medium bg-brand-soft text-brand-ink rounded">
                          {solution.label}
                        </span>
                      </div>
                    )}
                    <CodeEditor value={solution.code} language={note.language} onChange={() => {}} readOnly />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

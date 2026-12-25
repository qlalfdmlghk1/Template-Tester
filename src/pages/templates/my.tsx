import { useEffect } from "react";
import AppChip from "@/shared/ui/atoms/AppChip/AppChip";
import { useNavigate } from "react-router-dom";
import Navbar from "@/widgets/Navbar/Navbar";
import PageHeader from "@/shared/ui/molecules/PageHeader/PageHeader";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import AppFallback from "@/shared/ui/molecules/AppFallback/AppFallback";
import { useMyTemplates } from "@/entities/template/model/useMyTemplates";

export default function MyTemplates() {
  const navigate = useNavigate();
  const { templates, isLoading, loadTemplates, handleDelete } = useMyTemplates();

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleEdit = (templateId: string) => {
    navigate(`/templates/register?id=${templateId}`);
  };

  const handleCreateNew = () => {
    navigate("/templates/register");
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="max-w-[1120px] mx-auto px-4 py-4 sm:px-6 sm:py-6">
        <PageHeader
          title="내 템플릿"
          description="등록한 템플릿을 고치거나 지울 수 있어요."
          actions={<AppButton onClick={handleCreateNew}>+ 새 템플릿</AppButton>}
        />

        {isLoading ? (
          <div className="text-center py-12 text-textSecondary">템플릿을 불러오는 중...</div>
        ) : templates.length === 0 ? (
          <AppFallback
            type="empty"
            title="등록된 템플릿이 없어요."
            description="새 템플릿을 등록해보세요."
            buttonText="템플릿 등록하기"
            buttonIcon={null}
            onAction={handleCreateNew}
          />
        ) : (
          <div className="space-y-4">
            {templates.map((template) => (
              <div
                key={template.id}
                className="bg-surface p-4 sm:p-6 rounded-lg shadow-card transition-shadow hover:shadow-raised"
              >
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                      <h3 className="text-lg font-bold tracking-tight text-text m-0">{template.title}</h3>
                      <AppChip variant="primary">{template.type === "paragraph" ? "줄글형" : "문제형"}</AppChip>
                    </div>
                    {template.description && <p className="text-sm text-textSecondary mb-3">{template.description}</p>}
                    <div className="text-xs text-textSecondary">
                      등록일: {template.createdAt?.toLocaleDateString("ko-KR")}
                    </div>
                  </div>

                  <div className="flex shrink-0 justify-end gap-1">
                    <AppButton onClick={() => navigate(`/study/${template.id}`)} variant="outline" size="sm">
                      학습하기
                    </AppButton>
                    <AppButton onClick={() => handleEdit(template.id)} variant="ghost" size="sm">
                      수정
                    </AppButton>
                    <AppButton onClick={() => handleDelete(template.id, template.title)} variant="ghost" size="sm">
                      삭제
                    </AppButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

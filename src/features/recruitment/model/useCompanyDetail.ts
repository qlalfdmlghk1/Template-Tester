import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCompanies } from "@/entities/company/model/useCompanies";
import type { InterviewReview } from "@/entities/company/model/interview";
import { useApplications } from "@/entities/job-application/model/useApplications";

const LIST_PATH = "/companies/research";

/**
 * 기업 조사 보기 화면.
 *
 * 자소서를 쓸 때는 조사 내용을 읽기만 한다 — 편집 폼으로 읽으면
 * 입력 상자 안에서 스크롤하게 돼 불편하다. 읽기 전용 화면을 따로 둔다.
 */
export function useCompanyDetail(companyId?: string) {
  const { companies, isLoading, error, reload, editCompany } = useCompanies();
  const { applications } = useApplications();
  const navigate = useNavigate();
  // 목록의 검색어·필터를 그대로 들고 다닌다
  const { search } = useLocation();

  const company = companyId
    ? (companies.find((item) => item.id === companyId) ?? null)
    : null;

  /** 목록을 다 받아온 뒤에도 못 찾았다면 없는 기업이다 (삭제됐거나 잘못된 주소) */
  const notFound = Boolean(companyId) && !isLoading && !error && !company;

  const goToList = useCallback(
    () => navigate({ pathname: LIST_PATH, search }),
    [navigate, search],
  );

  const goToEdit = useCallback(
    () => navigate({ pathname: `${LIST_PATH}/${companyId}/edit`, search }),
    [navigate, companyId, search],
  );

  const saveInterviews = useCallback(
    async (interviews: InterviewReview[]) => {
      if (companyId) await editCompany(companyId, { interviews });
    },
    [companyId, editCompany],
  );

  const saveNextInterview = useCallback(
    async (nextInterviewOn: string | undefined) => {
      if (companyId) await editCompany(companyId, { nextInterviewOn });
    },
    [companyId, editCompany],
  );

  return {
    company,
    /** 이 기업에 지원한 건. 못 불러와도 보조 정보라 화면을 막지 않는다 */
    applications: applications.filter((application) => application.companyId === companyId),
    saveInterviews,
    saveNextInterview,
    // 저장 뒤 다시 읽는 동안에는 보던 화면을 그대로 둔다
    isLoading: isLoading && !company,
    error,
    notFound,
    reload,
    goToList,
    goToEdit,
  };
}

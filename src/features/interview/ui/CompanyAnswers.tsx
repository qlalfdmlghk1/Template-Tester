import { Link } from "react-router-dom";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { parseDateKey } from "@/shared/lib/date";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";

interface CompanyAnswersProps {
  items: InterviewAnswer[];
  /** 가장 가까운 면접. 없으면 null */
  interview: { companyName: string; dateKey: string } | null;
}

/** 회사마다 달라지는 답변은 따로 두었다가 면접이 잡히면 먼저 연습한다 */
export function CompanyAnswers({ items, interview }: CompanyAnswersProps) {
  if (items.length === 0) return null;
  const date = interview && parseDateKey(interview.dateKey);
  return (
    <aside aria-label="기업별 질문" className="p-5 bg-surface rounded-lg shadow-card">
      <p className="text-base font-bold text-text">{date ? `${interview.companyName} 면접 ${date.month}월 ${date.day}일` : `면접 전에 연습할 기업별 질문 ${items.length}개`}</p>
      <p className="mt-1 text-sm leading-relaxed text-textSecondary">
        {date ? "아래 기업별 질문부터 연습해요." : "기업마다 답이 달라서, 면접 일정이 잡히면 연습해요."}
      </p>
      <ul className="mt-3 pl-5 text-sm leading-relaxed list-disc text-text">
        {items.map(({ id, question }) => (
          <li key={id}>{question}</li>
        ))}
      </ul>
      {!date && (
        <Link to="/companies/research" className="inline-flex items-center gap-1 min-h-[44px] mt-1 -mb-2 text-sm font-semibold text-primary">
          면접 일정 등록
          <AppIcon name="chevron-right" size={16} />
        </Link>
      )}
    </aside>
  );
}

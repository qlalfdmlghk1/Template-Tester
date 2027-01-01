import type { ReactNode } from "react";
import { parseDateKey } from "@/shared/lib/date";
import { getAskedLabel } from "../model/practice";
import type { InterviewAnswer } from "@/entities/interview-answer/model/interview-answer.type";

function getStatus({ answer, practicedOn, result }: InterviewAnswer): string {
  if (!answer) return "답변 미작성";
  if (!practicedOn) return "연습 전";
  const { month, day } = parseDateKey(practicedOn);
  return `${month}월 ${day}일 ${result === "fix" ? "수정" : "연습 완료"}`;
}

/** 분야, 핵심, 기출, 취약 질문 표시와 연습 상태. children을 넘기면 상태 대신 보인다 */
export function AnswerTags({ item, children }: { item: InterviewAnswer; children?: ReactNode }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-textSecondary">
      <span className="px-2 py-0.5 font-semibold rounded-sm bg-purple-100 text-purple-700">{item.category}</span>
      {item.isCore && <span className="px-2 py-0.5 font-semibold rounded-sm bg-yellow-100 text-yellow-800">핵심</span>}
      {typeof item.askedBy === "string" && <span className="px-2 py-0.5 font-semibold rounded-sm bg-green-100 text-green-800">{getAskedLabel(item.askedBy)}</span>}
      {item.isMissed && <span className="px-2 py-0.5 font-semibold rounded-sm bg-brand-soft text-brand-ink">취약 질문</span>}
      {item.isPerCompany && <span className="px-2 py-0.5 font-semibold rounded-sm bg-gray-100 text-textSecondary">기업별</span>}
      {children ?? getStatus(item)}
    </span>
  );
}

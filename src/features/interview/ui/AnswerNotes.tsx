import { Fragment } from "react";
import type { ReactNode } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import type { AnswerNote } from "../model/note";

function Label({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-sm font-bold">
      <AppIcon name={icon} size={16} className="shrink-0" />
      {children}
    </p>
  );
}

/** 답변을 읽기 전에 볼 것. 떠올릴 키워드와, 전에 막혔던 답 */
export function NoteHead({ note: { isDraft, keywords, isFlow, past, fix } }: { note: AnswerNote }) {
  if (!isDraft && keywords.length === 0 && !past && !fix) return null;
  const Keywords = isFlow ? "ol" : "ul";
  return (
    <div className="flex flex-col gap-3 mb-5">
      {isDraft && (
        <p className="flex items-center gap-1.5 self-start px-2.5 py-1 text-sm font-semibold rounded-sm bg-yellow-100 text-yellow-800">
          <AppIcon name="pencil-square" size={16} className="shrink-0" />
          초안이에요. 내 말로 고쳐요
        </p>
      )}
      {keywords.length > 0 && (
        <Keywords aria-label={isFlow ? "말할 순서" : "키워드"} className="flex flex-wrap items-center gap-x-1.5 gap-y-2 list-none">
          {keywords.map((keyword, index) => (
            <Fragment key={keyword}>
              {isFlow && index > 0 && <AppIcon name="chevron-right" size={16} className="hidden sm:block shrink-0 text-textSecondary" />}
              <li className="flex items-center gap-2 px-3 py-2 text-base font-bold leading-snug rounded-md bg-brand-soft text-brand-ink">
                {isFlow && (
                  <span aria-hidden="true" className="flex items-center justify-center shrink-0 w-5 h-5 text-xs rounded-full bg-hero text-hero-ink">
                    {index + 1}
                  </span>
                )}
                {keyword}
              </li>
            </Fragment>
          ))}
        </Keywords>
      )}
      {(past || fix) && (
        <div className={cn("grid gap-2", past && fix && "sm:grid-cols-2")}>
          {past && (
            <div className="p-3.5 text-sm leading-relaxed rounded-md bg-gray-100 text-textSecondary">
              <Label icon="x-mark">그때 답</Label>
              <p className="mt-1">{past}</p>
            </div>
          )}
          {fix && (
            <div className="p-3.5 text-sm leading-relaxed rounded-md bg-green-100 text-green-800">
              <Label icon="check">이렇게 고치기</Label>
              <p className="mt-1">{fix}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** 답변을 읽은 다음 볼 것. 짧은 답, 꼬리질문, 조심할 점 */
export function NoteTail({ note: { short, followUps, checks, tips } }: { note: AnswerNote }) {
  const reminders = [...checks.map((text) => ({ text, isCheck: true })), ...tips.map((text) => ({ text, isCheck: false }))];
  if (!short && followUps.length === 0 && reminders.length === 0) return null;
  return (
    <div className="flex flex-col gap-3 mt-6">
      {short && (
        <div className="p-4 rounded-md bg-hero text-hero-ink">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Label icon="clock">짧게 말하면</Label>
            {short.hint && <span className="text-sm">{short.hint}</span>}
          </div>
          <p className="mt-2 text-base leading-relaxed">{short.text}</p>
        </div>
      )}
      {followUps.length > 0 && (
        <section aria-label="꼬리질문">
          <div className="flex flex-wrap items-center gap-x-2 mb-2 text-purple-700">
            <Label icon="chat-bubble-left-right">꼬리질문 {followUps.length}개</Label>
            <span className="text-sm text-textSecondary">먼저 답해 보고 눌러요</span>
          </div>
          <ul className="flex flex-col gap-2 list-none">
            {followUps.map(({ question, answer }) => (
              <li key={question}>
                <details className="group rounded-md bg-purple-100">
                  <summary className="flex items-center gap-2.5 min-h-[48px] px-4 py-2.5 text-base font-semibold text-text list-none cursor-pointer rounded-md [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    <span className="shrink-0 font-bold text-purple-700">Q</span>
                    <span className="flex-1 min-w-0">{question}</span>
                    <AppIcon name="chevron-down" size={18} className="shrink-0 group-open:rotate-180" />
                  </summary>
                  <p className="flex gap-2.5 px-4 pb-3.5 text-base leading-relaxed text-text">
                    <span className="shrink-0 font-bold text-purple-700">A</span>
                    {answer}
                  </p>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}
      {reminders.length > 0 && (
        <ul aria-label="조심할 점" className="flex flex-col gap-2 p-4 text-sm leading-relaxed list-none rounded-md bg-gray-100 text-text">
          {reminders.map(({ text, isCheck }) => (
            <li key={text} className="flex gap-2">
              <AppIcon name={isCheck ? "exclamation-circle" : "light-bulb"} size={18} className={cn("shrink-0 mt-0.5", isCheck ? "text-primary" : "text-textSecondary")} />
              <span className="min-w-0">
                {isCheck && <strong>확인할 것: </strong>}
                {text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

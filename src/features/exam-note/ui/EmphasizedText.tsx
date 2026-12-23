import { parseEmphasis } from "@/shared/lib/emphasis";

/** `**문구**`를 밑줄 친 굵은 글씨로 — 시험지의 "옳지 않은" 밑줄과 같은 표시 */
export function EmphasizedText({ text }: { text: string }) {
  return (
    <>
      {parseEmphasis(text).map((segment, index) =>
        segment.emphasized ? (
          <strong key={index} className="font-semibold underline underline-offset-4">
            {segment.text}
          </strong>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

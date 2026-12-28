/** 문제 글에서 <b>로 감싼 곳만 굵게 보여준다 */
export function QuestionText({ text }: { text: string }) {
  return (
    <>
      {text.split(/<b>(.*?)<\/b>/).map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part))}
    </>
  );
}

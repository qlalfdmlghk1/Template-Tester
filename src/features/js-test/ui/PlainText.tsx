/** 앱 글꼴은 역슬래시를 ₩로 그려서, 그 글자만 코드 글꼴로 보여준다 */
export function PlainText({ text }: { text: string }) {
  return (
    <>
      {text.split("\\").flatMap((part, index) =>
        index === 0
          ? [part]
          : [
              <span key={index} className="font-mono">
                \
              </span>,
              part,
            ],
      )}
    </>
  );
}

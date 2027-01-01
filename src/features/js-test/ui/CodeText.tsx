import { Fragment } from "react";

/** 이보다 긴 문자열은 좁은 화면에서 넘칠 수 있어 접히게 둔다 */
const MAX_UNBROKEN = 12;

/** 외우는 코드. 줄이 접혀도 따옴표 안이나 낱말 가운데가 아니라 메서드의 점(.) 앞에서 끊긴다. a.age 같은 값은 나누지 않는다 */
export function CodeText({ code }: { code: string }) {
  return (
    <>
      {code.split(/('[^'\n]*'|"[^"\n]*")/).map((part, index) => {
        if (index % 2 === 1) return part.length <= MAX_UNBROKEN ? <span key={index} className="whitespace-nowrap">{part}</span> : part;
        return part.split(/(?=\.[a-zA-Z]+\()/).map((piece, order) => (
          <Fragment key={`${index}-${order}`}>
            {piece.startsWith(".") && <wbr />}
            {piece}
          </Fragment>
        ));
      })}
    </>
  );
}

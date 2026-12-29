import { useId } from "react";
import type { KeyboardEvent } from "react";
import type { JsQuestion } from "@/entities/js-test/model/js-test.type";
import { toLiteral } from "../model/grade";

interface CodeBoxProps {
  question: JsQuestion;
  value: string;
  /** 낸 답이라 고칠 수 없는지 */
  readOnly?: boolean;
  autoFocus?: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

const ROWS = { expression: 1, statement: 2, body: 4, print: 1, read: 1 };

/** 주어지는 값을 코드로 적는다 */
function getGiven({ inputs = [], tests = [] }: JsQuestion): string {
  if (inputs[0] === "input") return `// 들어오는 입력\n${String(tests[0][0]).trimEnd()}\n\nconst fs = require('fs');`;
  return inputs.map((name, index) => `let ${name} = ${toLiteral(tests[0][index])};`).join("\n");
}

function getExpected({ mode, outputs = [], expected, expectedText, showsInput }: JsQuestion): string {
  if (mode === "print") return `// 기대 출력\n${expected[0]}`;
  if (mode === "statement") return `// 기대 결과: [${outputs.join(", ")}] = ${expected[0]}`;
  return `// 기대 결과: ${expectedText ?? (showsInput ? `${expected[0].replace(" / ", "  (남은 ")})` : expected[0])}`;
}

/** 주어진 값과 기대 결과 사이에 답을 쓰는 칸 */
export function CodeBox({ question, value, readOnly = false, autoFocus = false, onChange, onSubmit }: CodeBoxProps) {
  const id = useId();
  const { mode, inputs = [], code } = question;
  const isLong = mode === "body" || mode === "statement";

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    // 한 줄 답은 Enter로, 여러 줄 답은 Ctrl+Enter로 낸다
    if (!event.ctrlKey && !event.metaKey && (event.shiftKey || isLong)) return;
    event.preventDefault();
    if (value.trim()) onSubmit();
  };

  return (
    <div className="p-4 rounded-md bg-gray-50 text-sm sm:text-base leading-relaxed text-text font-mono">
      <pre className="font-mono whitespace-pre-wrap break-words">{mode === "read" ? code : getGiven(question)}</pre>
      {mode === "expression" && <pre className="mt-3 font-mono">const answer =</pre>}
      {mode === "body" && <pre className="mt-3 font-mono whitespace-pre-wrap">{`function solution(${inputs.join(", ")}) {`}</pre>}
      <label htmlFor={id} className="sr-only">
        내 답
      </label>
      <textarea
        id={id}
        value={value}
        readOnly={readOnly}
        autoFocus={autoFocus}
        rows={ROWS[mode]}
        // 긴 답이 여러 줄로 접혀도 다 보이게 칸이 늘어난다
        style={{ minHeight: `${ROWS[mode] * 1.5 + 1.5}em` }}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        className="block w-full my-2 px-3 py-2.5 text-base leading-normal font-mono rounded-sm border border-gray-400 bg-surface text-text resize-y [field-sizing:content] read-only:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      />
      {mode === "body" && <pre className="font-mono">{"}"}</pre>}
      {mode !== "read" && <pre className="mt-2 font-mono whitespace-pre-wrap break-words text-textSecondary">{getExpected(question)}</pre>}
    </div>
  );
}

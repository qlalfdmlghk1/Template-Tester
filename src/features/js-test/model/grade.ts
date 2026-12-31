import type { JsQuestion, JsResult } from "@/entities/js-test/model/js-test.type";
import { buildSource } from "@/entities/js-test/model/source";
import type { JsOutput } from "@/entities/js-test/model/source";

const TIME_LIMIT_MS = 1500;
const CORRECT: JsResult = { isCorrect: true, message: "" };
const wrong = (message: string): JsResult => ({ isCorrect: false, message });

/** 답을 Worker에서 돌린다. 끝나지 않는 반복문이면 멈춘다 */
function runInWorker(source: string): Promise<JsOutput[]> {
  return new Promise((resolve) => {
    let worker: Worker | undefined;
    let url = "";
    let timer = 0;
    const finish = (outputs: JsOutput[]) => {
      window.clearTimeout(timer);
      worker?.terminate();
      URL.revokeObjectURL(url);
      resolve(outputs);
    };
    try {
      url = URL.createObjectURL(new Blob([`${source}\npostMessage(runAll());`], { type: "text/javascript" }));
      worker = new Worker(url);
      worker.onmessage = (event: MessageEvent<JsOutput[]>) => finish(event.data);
      worker.onerror = (event) => {
        event.preventDefault();
        finish([{ error: (event.message || "SyntaxError").replace(/^Uncaught /, "") }]);
      };
      timer = window.setTimeout(() => finish([{ error: "시간 초과" }]), TIME_LIMIT_MS);
    } catch {
      finish([{ error: "이 브라우저에서는 코드를 실행할 수 없어요" }]);
    }
  });
}

function explainError(error: string): string {
  if (/is not defined/.test(error)) return `${error} → let이나 const가 빠졌거나 이름이 틀렸어요.`;
  if (/is not a function/.test(error)) return `${error} → 그 자리에 쓸 수 없는 메서드예요.`;
  if (/SyntaxError/.test(error)) return `${error} → 괄호, 쉼표, 세미콜론을 확인하세요.`;
  if (/시간 초과/.test(error)) return `${error} → 끝나지 않는 반복문이에요.`;
  return error;
}

/** 값을 코드에 적는 모양으로 */
export function toLiteral(value: unknown): string {
  if (typeof value === "string") return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n")}'`;
  if (Array.isArray(value)) return `[${value.map(toLiteral).join(", ")}]`;
  if (value === null || typeof value !== "object") return String(value);
  const entries = value as Record<string, unknown>;
  if (Array.isArray(entries.$m)) return `new Map(${entries.$m.length > 0 ? toLiteral(entries.$m) : ""})`;
  if (Array.isArray(entries.$s)) return `new Set(${toLiteral(entries.$s)})`;
  return `{ ${Object.keys(entries).map((key) => `${key}: ${toLiteral(entries[key])}`).join(", ")} }`;
}

/** 실행 결과를 기대 결과와 견준다 */
export function judge({ mode, inputs = [], tests = [], expected }: JsQuestion, outputs: JsOutput[]): JsResult {
  for (const [index, answer] of expected.entries()) {
    const output = outputs[index] ?? outputs[outputs.length - 1];
    if (!output || output.error !== undefined) return wrong(explainError(output?.error ?? "결과가 없어요"));
    if (output.value === answer) continue;
    if (output.value === "undefined" && mode === "body") return wrong("결과가 undefined예요. return을 빠뜨렸는지 보세요.");
    const given = index > 0 ? `다른 입력 ${inputs.map((name, order) => `${name} = ${toLiteral(tests[index][order])}`).join(", ")}에서 ` : "";
    return wrong(`${given}기대 ${answer || "(빈 출력)"} / 내 결과 ${output.value || "(출력 없음)"}`);
  }
  return CORRECT;
}

/** 띄어쓰기, 주석, 세미콜론, 따옴표 종류는 달라도 같은 코드로 본다. 따옴표 안의 글자는 그대로 견준다 */
const toBareCode = (code: string) =>
  code
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    // 주석 안에도 따옴표가 있어서 주석부터 지운다. 따옴표 안의 //는 주석이 아니다
    .replace(/('[^'\n]*'|"[^"\n]*"|`[^`]*`)|\/\/.*/g, (_, quoted?: string) => quoted ?? "")
    .split(/('[^'\n]*'|"[^"\n]*"|`[^`]*`)/)
    .map((part, index) => (index % 2 === 1 ? part.replace(/^"|"$/g, "'") : part.replace(/[\s;]/g, "")))
    .join("");

/** 외울 줄을 그대로 따라 썼는지 */
export const isSameCode = (written: string, key: string) => toBareCode(written) === toBareCode(key);

const toPlain = (text: string) => text.replace(/[\s,"'`[\];]/g, "").toLowerCase();

/** 쓴 코드를 실제로 돌려 채점한다. 모범 답안과 달라도 결과가 맞으면 정답 */
export async function gradeAnswer(question: JsQuestion, code: string): Promise<JsResult> {
  if (!code.trim()) return wrong("모르겠어요로 넘어간 문제예요.");
  if (question.mode === "read") return toPlain(code) === toPlain(question.expected[0]) ? CORRECT : wrong(`실제 출력은 ${question.expected[0]}`);
  return judge(question, await runInWorker(buildSource(question, code)));
}

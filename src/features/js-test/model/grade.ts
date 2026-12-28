import type { JsQuestion, JsResult } from "@/entities/js-test/model/js-test.type";

/** 테스트 하나를 돌린 결과 */
export interface JsOutput {
  value?: string;
  error?: string;
}

const TIME_LIMIT_MS = 1500;
const CORRECT: JsResult = { isCorrect: true, message: "" };
const wrong = (message: string): JsResult => ({ isCorrect: false, message });

/** 휴대폰 키보드가 바꾼 따옴표를 되돌리고, 식 하나를 묻는 문제에서는 변수 선언과 return을 떼어 낸다 */
function cleanCode({ mode }: JsQuestion, code: string): string {
  const text = code.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\u00a0/g, " ").trim();
  if (mode !== "expression") return text;
  return text
    .replace(/^(const|let|var)\s+[\w$]+\s*=(?!=)\s*/, "")
    .replace(/^return\s+/, "")
    .replace(/[;\s]+$/, "");
}

/** 결과를 비교할 글자로 바꾼다. Worker 안에서 돌도록 글자로 둔다 */
const HELPERS = `
const toText=x=>{if(x===undefined)return 'undefined';if(x===null)return 'null';if(typeof x==='number')return Object.is(x,-0)?'0':String(x);if(typeof x==='bigint')return x+'n';if(typeof x==='string')return JSON.stringify(x);if(typeof x==='function')return '함수';if(Array.isArray(x))return '['+Array.from(x,toText).join(', ')+']';if(x instanceof Set)return 'Set '+toText([...x]);if(x instanceof Map)x=Object.fromEntries(x);if(typeof x==='object')return '{'+Object.keys(x).sort().map(k=>k+': '+toText(x[k])).join(', ')+'}';return String(x)};
let input='',printed='';
const fs={readFileSync:(path,encoding)=>encoding?input:{toString:()=>input}},require=()=>fs;
const console={log:(...items)=>{printed+=items.map(x=>typeof x==='string'?x:toText(x)).join(' ')+'\\n'}},process={stdout:{write:text=>{printed+=String(text)}}};
const revive=x=>x&&x.$m?new Map(x.$m):x&&x.$s?new Set(x.$s):x;
`;

/** 답을 모든 테스트에 돌려 결과 목록을 돌려주는 코드 */
export function buildSource(question: JsQuestion, code: string): string {
  const { mode, inputs = [], outputs = [], tests = [], after, showsInput } = question;
  const text = cleanCode(question, code);
  const body = mode === "expression" ? `return (\n${text}\n);` : mode === "statement" ? `${text}\n;return [${outputs.join(",")}];` : text;
  return `${HELPERS}
const tests=${JSON.stringify(tests)};
const after=${after ? `function(r,a){${after}}` : "null"};
function runAll(){return tests.map(test=>{
  const args=test.map(revive);printed='';if(${inputs[0] === "input"})input=args[0];
  try{
    let result=solution(...args);
    if(${mode === "print"})return {value:printed.split('\\n').map(line=>line.trimEnd()).join('\\n').trimEnd()};
    if(after)result=after(result,args);
    return {value:toText(result)${showsInput ? `+' / ${inputs[0]}: '+toText(args[0])` : ""}};
  }catch(e){return {error:e.name+': '+e.message}}
})}
function solution(${inputs.join(",")}){'use strict';
${body}
}
`;
}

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

const toPlain = (text: string) => text.replace(/[\s,"'`[\];]/g, "").toLowerCase();

/** 쓴 코드를 실제로 돌려 채점한다. 모범 답안과 달라도 결과가 맞으면 정답 */
export async function gradeAnswer(question: JsQuestion, code: string): Promise<JsResult> {
  if (!code.trim()) return wrong("모르겠어요로 넘어간 문제예요.");
  if (question.mode === "read") return toPlain(code) === toPlain(question.expected[0]) ? CORRECT : wrong(`실제 출력은 ${question.expected[0]}`);
  return judge(question, await runInWorker(buildSource(question, code)));
}

import type { JsQuestion } from "./js-test.type";

/** 테스트 하나를 돌린 결과 */
export interface JsOutput {
  value?: string;
  error?: string;
}

/** 휴대폰 키보드가 바꾼 따옴표를 되돌리고, 식 하나를 묻는 문제에서는 변수 선언과 return을 떼어 낸다 */
function cleanCode({ mode }: Pick<JsQuestion, "mode">, code: string): string {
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
export function buildSource(question: Omit<JsQuestion, "expected" | "question" | "answer">, code: string): string {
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

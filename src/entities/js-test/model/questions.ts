import { createRandomKit } from "./drillKit";
import type { JsDraft } from "./drillKit";
import { DRILLS } from "./drills";
import { getJsItem } from "./items";
import { buildSource } from "./source";
import type { JsOutput } from "./source";
import type { JsQuestion, JsVariant } from "./js-test.type";

const execute = (source: string): JsOutput[] => new Function(`${source}\nreturn runAll();`)();

/** 우리가 적은 모범 답안을 실행해 기대 결과를 얻는다. 사용자가 쓴 코드는 여기서 돌리지 않는다 */
function runAnswer(draft: JsDraft): string[] {
  const isRead = draft.mode === "read";
  const source = isRead ? buildSource({ mode: "print", inputs: [], tests: [[]] }, draft.code ?? "") : buildSource(draft, draft.answer);
  return execute(source).map(({ value, error }) => {
    if (value === undefined) throw new Error(`모범 답안 실행 실패: ${error}`);
    return value;
  });
}

/** 숫자가 공교롭게 뽑혀 엉뚱한 답도 맞는 문제인지. 답이 늘 같거나, 받은 값을 그대로 내도 맞거나, 비교 함수 없는 sort로도 맞는 경우 */
function isWeak(draft: JsDraft, expected: string[]): boolean {
  const { mode, answer, inputs = [], outputs = [] } = draft;
  if (mode === "read") return false;
  if (new Set(expected).size === 1) return true;
  const shortcuts: string[] = [];
  if (mode === "expression") shortcuts.push(inputs[0]);
  if (mode === "statement" && outputs.every((name) => inputs.includes(name))) shortcuts.push("");
  if (answer.includes(".sort((a, b) => a - b)")) shortcuts.push(answer.replace(".sort((a, b) => a - b)", ".sort()"));
  return shortcuts.some((code) => execute(buildSource(draft, code)).every(({ value }, index) => value === expected[index]));
}

const MAX_TRIES = 50;

const cache = new Map<string, JsQuestion>();

/** 문법과 번호로 문제를 만든다. 같은 번호면 늘 같은 문제다 */
export function getJsQuestion(id: string, variant: JsVariant): JsQuestion {
  if (variant === "a" || variant === "b") return getJsItem(id)![variant];
  const key = `${id}/${variant}`;
  const saved = cache.get(key);
  if (saved) return saved;
  const [shape, seed] = variant.split(":").map(Number);
  let draft: JsDraft;
  let expected: string[];
  let tries = 0;
  do {
    // 씨앗이 같으면 다시 뽑는 순서도 같아 늘 같은 문제가 된다
    draft = DRILLS[id][shape](createRandomKit(seed + tries * 1_000_003));
    expected = runAnswer(draft);
    tries += 1;
  } while (isWeak(draft, expected) && tries < MAX_TRIES);
  const question = { ...draft, expected, answer: draft.mode === "read" ? expected[0] : draft.answer };
  cache.set(key, question);
  return question;
}

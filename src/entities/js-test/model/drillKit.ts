import type { JsMode, JsQuestion } from "./js-test.type";

/** 기대 결과를 아직 모르는 문제 */
export type JsDraft = Omit<JsQuestion, "expected">;
export type DrillMaker = (r: RandomKit) => JsDraft;

/** 문법마다 있는 문제 모양의 수 */
export const SHAPE_COUNT = 5;

const WORDS = ["apple", "banana", "level", "hello", "world", "code", "tree", "script", "react", "data", "radar", "stack", "queue", "string", "number"];

/** 같은 씨앗이면 늘 같은 문제가 나오는 난수 (mulberry32) */
export function createRandomKit(seed: number) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /** min부터 max까지 (둘 다 포함) */
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const pick = <T,>(items: T[]): T => items[int(0, items.length - 1)];
  /** 겹치지 않게 count개 */
  const sample = <T,>(items: T[], count: number): T[] => {
    const rest = [...items];
    return Array.from({ length: count }, () => rest.splice(int(0, rest.length - 1), 1)[0]);
  };
  return {
    int,
    pick,
    sample,
    ints: (count: number, min: number, max: number) => Array.from({ length: count }, () => int(min, max)),
    word: () => pick(WORDS),
    words: (count: number) => sample(WORDS, count),
    /** 대문자와 소문자를 섞는다. 둘 다 꼭 들어간다 */
    mixed: (word: string) => {
      const upper = int(1, word.length - 1);
      return [...word].map((c, index) => (index === upper || (index > 0 && int(0, 2) === 0 && index !== 1) ? c.toUpperCase() : c)).join("");
    },
  };
}
export type RandomKit = ReturnType<typeof createRandomKit>;

/** 숫자나 글자 뒤의 조사를 읽는 소리에 맞춘다. 3를 → 3을, 'a'을(를) → 'a'를 */
export function fixParticles(text: string): string {
  return text.replace(/([0-9a-z가-힣/_])('?)(을\(를\)|이\(가\)|(?<=[0-9])(?:을|를|으로|로))(?=[ <])/gi, (_, last: string, quote: string, particle: string) => {
    const isHangul = /[가-힣]/.test(last);
    const hasFinal = isHangul ? (last.charCodeAt(0) - 0xac00) % 28 > 0 : /[013678lmnr]/i.test(last);
    if (particle.startsWith("이")) return `${last}${quote}${hasFinal ? "이" : "가"}`;
    if (particle.endsWith("로")) return `${last}${quote}${/[036]/.test(last) ? "으로" : "로"}`;
    return `${last}${quote}${hasFinal ? "을" : "를"}`;
  });
}

const create = (mode: JsMode) => (question: string, inputs: string, tests: unknown[][], answer: string, extra: Partial<JsDraft> = {}): JsDraft => ({ mode, question: fixParticles(question), inputs: inputs.split(" "), tests, answer, ...extra });

export const expression = create("expression");
export const bodyQuestion = create("body");
export const print = create("print");
export const statement = (question: string, inputs: string, outputs: string[], tests: unknown[][], answer: string): JsDraft => create("statement")(question, inputs, tests, answer, { outputs });
/** 출력 결과를 읽는 문제. 답은 코드를 실행해서 얻는다 */
export const readOutput = (code: string): JsDraft => ({ mode: "read", question: "출력 결과를 쓰세요.", code, answer: "" });

import { JS_IDS, getJsItem } from "./items";
import { createJsTest, finishJsRun, submitJsAnswer } from "./jsTest";
import type { JsTest } from "./js-test.type";

/** 시험지에 있는 문제. 번호로 찾으니 시험지를 만든 뒤에 더한 문법은 뺀다 */
export const SHEET_IDS = JS_IDS.filter((id) => !["gr6", "ou7", "ou8", "lo7", "lo8", "ar7", "se2", "so6", "st10"].includes(id));

/** 따로 푼 시험지의 결과 */
export interface SheetResult {
  variant: "a" | "b";
  /** 틀린 문제와 그때 쓴 답 */
  wrong: Map<string, string>;
  flags: string[];
}

const LINE_BREAK = / ?⏎ ?/g;
const EMPTY = "미응답";
const toBare = (text: string) => text.replace(/\s/g, "");

/** 시험지에서 복사한 글을 읽는다. 잘렸거나 다른 글이면 까닭을 알려준다 */
export function parseSheetResult(text: string): { result: SheetResult } | { error: string } {
  const head = text.match(/\[JS 기본 문법 점검 TEST\]\s*(\d+)\/(\d+)/);
  if (!head) return { error: "시험지에서 복사한 결과가 아니에요." };
  const [correct, total] = [Number(head[1]), Number(head[2])];
  if (total !== SHEET_IDS.length) return { error: `${SHEET_IDS.length}문제짜리 시험지만 가져올 수 있어요.` };

  const flagLine = text.match(/^헷갈림:(.*)$/m);
  if (!flagLine) return { error: "글이 끝까지 복사되지 않았어요. 시험지에서 다시 복사해 주세요." };
  const toId = (number: string) => SHEET_IDS[Number(number) - 1];

  const wrong = new Map<string, string>();
  const keys = new Map<string, string>();
  for (const [, number, rest] of text.matchAll(/^\s*(\d+)번 내 답: (.*)$/gm)) {
    const cut = rest.lastIndexOf(" / 정답: ");
    const id = toId(number);
    if (cut < 0 || !id) return { error: `${number}번 줄을 읽지 못했어요. 시험지에서 다시 복사해 주세요.` };
    const answer = rest.slice(0, cut).replace(LINE_BREAK, "\n");
    wrong.set(id, answer === EMPTY ? "" : answer);
    keys.set(id, toBare(rest.slice(cut + " / 정답: ".length).replace(LINE_BREAK, "\n")));
  }
  if (wrong.size !== total - correct) return { error: `틀린 문제가 ${total - correct}개여야 하는데 ${wrong.size}개만 있어요. 시험지에서 다시 복사해 주세요.` };

  // 시험지도 두 벌이라, 적힌 정답이 더 많이 맞는 쪽을 푼 것으로 본다
  const countSame = (variant: "a" | "b") => [...keys].filter(([id, key]) => key === toBare(getJsItem(id)![variant].answer)).length;
  const flags = [...flagLine[1].matchAll(/(\d+)번/g)].flatMap(([, number]) => toId(number) ?? []);
  return { result: { variant: countSame("b") > countSame("a") ? "b" : "a", wrong, flags } };
}

/** 시험지 결과를 끝난 진단으로 바꾼다. 풀던 진단은 지우고 지난 점수는 남긴다 */
export function importSheetResult(previous: JsTest | null, { variant, wrong, flags }: SheetResult, dateKey: string): JsTest {
  const base = createJsTest(SHEET_IDS);
  const start: JsTest = {
    ...base,
    test: { ...base.test, variants: Object.fromEntries(SHEET_IDS.map((id) => [id, variant] as const)) },
    flags,
    hardIds: previous?.hardIds ?? [],
    // 처음 푸는 진단이면 풀다 만 기록이 두 번 틀린 것으로 세어지지 않게 비운다
    ...(previous && previous.history.length > 0 && { stats: previous.stats, history: previous.history }),
  };
  const done = SHEET_IDS.reduce((state, id) => submitJsAnswer(state, "test", id, wrong.get(id) ?? "", { isCorrect: !wrong.has(id), message: "" }, dateKey), start);
  // 푼 날을 모르므로 오늘 공부한 것으로 치지 않는다
  return { ...finishJsRun(done, "test", dateKey), log: previous?.log ?? [] };
}

import raw from "./items.json";
import type { JsItem } from "./js-test.type";

export const JS_TOPICS = ["입력", "출력·숫자", "조건·반복", "배열 기본", "배열 메서드", "정렬", "문자열", "2차원·객체"];

/** 코딩 테스트에 나오는 기본 문법. 주제 순서대로 */
export const JS_ITEMS = (raw as unknown as JsItem[]).slice().sort((a, b) => a.topic - b.topic);

export const JS_IDS = JS_ITEMS.map(({ id }) => id);

const itemsById = new Map(JS_ITEMS.map((item) => [item.id, item]));

export function getJsItem(id: string): JsItem | undefined {
  return itemsById.get(id);
}

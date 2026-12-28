import raw from "./items.json";
import type { JsItem } from "./js-test.type";

/** 코딩 테스트에 나오는 기본 문법. 주제 순서대로 */
export const JS_ITEMS = (raw as unknown as JsItem[]).slice().sort((a, b) => a.topic - b.topic);

export const JS_IDS = JS_ITEMS.map(({ id }) => id);

const itemsById = new Map(JS_ITEMS.map((item) => [item.id, item]));

export function getJsItem(id: string): JsItem | undefined {
  return itemsById.get(id);
}

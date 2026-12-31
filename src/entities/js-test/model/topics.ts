export const JS_TOPICS = ["입력", "출력·숫자", "조건·반복·함수", "배열 기본", "배열 메서드", "정렬", "문자열", "2차원·객체"];

const TOPIC_BY_PREFIX: Record<string, number> = { in: 0, ou: 1, lo: 2, ar: 3, me: 4, se: 4, so: 5, st: 6, gr: 7, ob: 7, mp: 7 };

/** 문제를 모두 불러오지 않고 번호만으로 주제를 안다 */
export const getTopicOf = (id: string): number => TOPIC_BY_PREFIX[id.slice(0, 2)] ?? 0;

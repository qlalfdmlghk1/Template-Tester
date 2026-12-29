/** 장기 목표. 계정마다 하나 */
export interface Goal {
  /** 직접 적은 목표. 아직 없으면 빈 글자 */
  text: string;
  /** 끝냈다고 체크한 단계 */
  doneIds: string[];
}

export const EMPTY_GOAL: Goal = { text: "", doneIds: [] };

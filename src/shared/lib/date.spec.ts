import { describe, it, expect } from "vitest";
import {
  toKstDateKey,
  addDaysToDateKey,
  toDateKey,
  parseDateKey,
  getMonthMatrix,
  getPreviousMonth,
  getNextMonth,
  getStudyDateKey, getWeek,
} from "./date";

describe("toKstDateKey", () => {
  it("UTC 오후 시각을 KST 다음 날로 변환해야 한다", () => {
    // 2026-07-25T16:27:50Z = KST 2026-07-26 01:27 (실제 BaekjoonHub 커밋 시각)
    expect(toKstDateKey("2026-07-25T16:27:50Z")).toBe("2026-07-26");
  });

  it("KST 자정 직전(UTC 14:59:59)은 같은 날로 남아야 한다", () => {
    expect(toKstDateKey("2026-07-25T14:59:59Z")).toBe("2026-07-25");
  });

  it("KST 자정 정각(UTC 15:00:00)에 날짜가 넘어가야 한다", () => {
    expect(toKstDateKey("2026-07-25T15:00:00Z")).toBe("2026-07-26");
  });

  it("UTC 자정은 KST 같은 날 오전 9시이므로 날짜가 유지돼야 한다", () => {
    expect(toKstDateKey("2026-07-25T00:00:00Z")).toBe("2026-07-25");
  });

  it("연말 경계를 넘겨야 한다", () => {
    expect(toKstDateKey("2025-12-31T15:00:00Z")).toBe("2026-01-01");
  });

  it("Date 객체도 받아야 한다", () => {
    expect(toKstDateKey(new Date("2026-07-25T16:27:50Z"))).toBe("2026-07-26");
  });
});

describe("addDaysToDateKey", () => {
  it("다음 날을 계산해야 한다", () => {
    expect(addDaysToDateKey("2026-07-25", 1)).toBe("2026-07-26");
  });

  it("이전 날을 계산해야 한다", () => {
    expect(addDaysToDateKey("2026-07-01", -1)).toBe("2026-06-30");
  });

  it("월말 경계를 넘겨야 한다", () => {
    expect(addDaysToDateKey("2026-01-31", 1)).toBe("2026-02-01");
  });

  it("윤년 2월 29일을 계산해야 한다", () => {
    expect(addDaysToDateKey("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("평년 2월은 28일에서 3월로 넘어가야 한다", () => {
    expect(addDaysToDateKey("2026-02-28", 1)).toBe("2026-03-01");
  });
});

describe("toDateKey / parseDateKey", () => {
  it("한 자리 월·일을 0으로 채워야 한다", () => {
    expect(toDateKey(2026, 1, 5)).toBe("2026-01-05");
  });

  it("파싱 결과가 원본과 왕복해야 한다", () => {
    expect(parseDateKey("2026-07-26")).toEqual({ year: 2026, month: 7, day: 26 });
  });
});

describe("getMonthMatrix", () => {
  it("항상 6주 × 7일이어야 한다", () => {
    const matrix = getMonthMatrix(2026, 7);
    expect(matrix).toHaveLength(6);
    matrix.forEach((week) => expect(week).toHaveLength(7));
  });

  it("첫 칸은 1일이 속한 주의 일요일이어야 한다", () => {
    // 2026-07-01은 수요일 → 그 주 일요일은 6월 28일
    const matrix = getMonthMatrix(2026, 7);
    expect(matrix[0][0].dateKey).toBe("2026-06-28");
    expect(matrix[0][0].isCurrentMonth).toBe(false);
  });

  it("이번 달 날짜에만 isCurrentMonth가 true여야 한다", () => {
    const matrix = getMonthMatrix(2026, 7);
    const currentMonthDays = matrix.flat().filter((cell) => cell.isCurrentMonth);
    expect(currentMonthDays).toHaveLength(31);
    expect(currentMonthDays[0].dateKey).toBe("2026-07-01");
    expect(currentMonthDays[30].dateKey).toBe("2026-07-31");
  });

  it("1일이 일요일인 달은 앞 칸 채움이 없어야 한다", () => {
    // 2026-02-01은 일요일
    const matrix = getMonthMatrix(2026, 2);
    expect(matrix[0][0].dateKey).toBe("2026-02-01");
    expect(matrix[0][0].isCurrentMonth).toBe(true);
  });

  it("윤년 2월은 29일까지 있어야 한다", () => {
    const matrix = getMonthMatrix(2028, 2);
    const days = matrix.flat().filter((cell) => cell.isCurrentMonth);
    expect(days).toHaveLength(29);
  });

  it("연말 달은 다음 해 1월로 채워져야 한다", () => {
    const matrix = getMonthMatrix(2026, 12);
    const lastCell = matrix[5][6];
    expect(lastCell.isCurrentMonth).toBe(false);
    expect(lastCell.dateKey.startsWith("2027-01")).toBe(true);
  });

  it("weekday가 0(일)부터 6(토)까지 순서대로 매겨져야 한다", () => {
    const matrix = getMonthMatrix(2026, 7);
    expect(matrix[0].map((cell) => cell.weekday)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

describe("getPreviousMonth / getNextMonth", () => {
  it("1월의 이전 달은 전년 12월이어야 한다", () => {
    expect(getPreviousMonth(2026, 1)).toEqual({ year: 2025, month: 12 });
  });

  it("12월의 다음 달은 다음 해 1월이어야 한다", () => {
    expect(getNextMonth(2026, 12)).toEqual({ year: 2027, month: 1 });
  });

  it("연중에는 연도가 유지돼야 한다", () => {
    expect(getPreviousMonth(2026, 7)).toEqual({ year: 2026, month: 6 });
    expect(getNextMonth(2026, 7)).toEqual({ year: 2026, month: 8 });
  });
});

describe("공부 날짜", () => {
  it("새벽 5시 전은 전날로 본다", () => {
    expect(getStudyDateKey(new Date("2026-12-26T01:00:00+09:00"))).toBe("2026-12-25");
    expect(getStudyDateKey(new Date("2026-12-26T04:59:00+09:00"))).toBe("2026-12-25");
    expect(getStudyDateKey(new Date("2026-12-26T05:00:00+09:00"))).toBe("2026-12-26");
  });

  it("한 주는 월요일에 시작한다", () => {
    expect(getWeek("2026-12-25")).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(getWeek("2026-12-27")[0]).toBe("2026-12-21");
    expect(getWeek("2026-12-28")[0]).toBe("2026-12-28");
  });
});

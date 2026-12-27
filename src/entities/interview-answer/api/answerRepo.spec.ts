import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDoc, setDoc } from "firebase/firestore";
import { loadAnswerRepo, saveAnswerRepo } from "./answerRepo.api";

vi.mock("@/shared/api/firebase", () => ({ db: {}, auth: {} }));
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, ...path: string[]) => path.join("/"),
  deleteField: () => "DELETED",
  getDoc: vi.fn(),
  setDoc: vi.fn(),
}));

const KEY = "build-up:answer-repo:me";
const repo = { owner: "me", repo: "notes", token: "test-token" };
const setAccount = (answerRepo?: unknown) => vi.mocked(getDoc).mockResolvedValue({ data: () => (answerRepo ? { answerRepo } : undefined) } as never);

describe("면접 답변 레포 연결", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(setDoc).mockReset().mockResolvedValue(undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("계정에 저장한 연결을 어느 기기에서나 읽는다", async () => {
    setAccount(repo);
    expect(await loadAnswerRepo("me")).toEqual(repo);
    expect(setDoc).not.toHaveBeenCalled();
  });
  it("이 기기에만 있던 열쇠는 계정으로 옮기고 기기에서 지운다", async () => {
    setAccount();
    localStorage.setItem(KEY, JSON.stringify(repo));
    expect(await loadAnswerRepo("me")).toEqual(repo);
    expect(setDoc).toHaveBeenCalledWith("calendarSettings/me", { answerRepo: repo }, { merge: true });
    await vi.waitFor(() => expect(localStorage.getItem(KEY)).toBeNull());
  });
  it("계정에 옮기지 못하면 기기의 열쇠를 남겨 둔다", async () => {
    setAccount();
    vi.mocked(setDoc).mockRejectedValue(new Error("denied"));
    localStorage.setItem(KEY, JSON.stringify(repo));
    expect(await loadAnswerRepo("me")).toEqual(repo);
    await Promise.resolve();
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });
  it("계정을 읽지 못하면 기기의 열쇠를 쓴다", async () => {
    vi.mocked(getDoc).mockRejectedValue(new Error("offline"));
    localStorage.setItem(KEY, JSON.stringify(repo));
    expect(await loadAnswerRepo("me")).toEqual(repo);
    expect(setDoc).not.toHaveBeenCalled();
  });
  it("연결을 끊으면 계정과 기기에서 모두 지운다", async () => {
    localStorage.setItem(KEY, JSON.stringify(repo));
    await saveAnswerRepo("me", null);
    expect(setDoc).toHaveBeenCalledWith("calendarSettings/me", { answerRepo: "DELETED" }, { merge: true });
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

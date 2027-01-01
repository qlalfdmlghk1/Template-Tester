import type { AiceItem } from "@/entities/aice/model/items";
import fakes from "./fakes.py?raw";
import grader from "./grader.py?raw";

export interface AiceResult {
  isCorrect: boolean;
  message: string;
  /** 파이썬을 불러오지 못해 글자로만 견줬는지 */
  isTextOnly?: boolean;
}

/** 브라우저에서 도는 파이썬. 판다스와 사이킷런까지 처음에 약 40MB를 받고, 그 뒤로는 저장된 것을 쓴다 */
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/";
const LOAD_LIMIT_MS = 120_000;
const RUN_LIMIT_MS = 30_000;

const WORKER_SOURCE = `
importScripts(${JSON.stringify(`${PYODIDE_URL}pyodide.js`)});
const ready = (async () => {
  const py = await loadPyodide({ indexURL: ${JSON.stringify(PYODIDE_URL)} });
  await py.loadPackage(["pandas", "scikit-learn"]);
  py.runPython(${JSON.stringify(`${fakes}\n${grader}`)});
  return py;
})();
ready.then(() => postMessage({ type: "ready" }), (error) => postMessage({ type: "failed", message: String(error) }));
onmessage = async ({ data }) => {
  const py = await ready;
  try {
    for (const name of ["xgboost", "lightgbm"]) if (data.code.includes(name)) await py.loadPackage(name);
    const grade = py.globals.get("grade");
    postMessage({ type: "graded", result: JSON.parse(grade(data.setup, data.code, data.check)) });
  } catch (error) {
    postMessage({ type: "graded", result: { isCorrect: false, message: String(error).slice(0, 160) } });
  }
};
`;

let loading: Promise<Worker> | null = null;

/** 한 번 불러온 파이썬을 계속 쓴다. 실패하면 다음에 다시 불러온다 */
export function loadPython(): Promise<Worker> {
  loading ??= new Promise<Worker>((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    const fail = (message: string) => {
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      loading = null;
      reject(new Error(message));
    };
    const timer = window.setTimeout(() => fail("시간 초과"), LOAD_LIMIT_MS);
    worker.onerror = (event) => {
      event.preventDefault();
      fail(event.message || "불러오기 실패");
    };
    worker.onmessage = ({ data }: MessageEvent<{ type: string; message?: string }>) => {
      if (data.type === "failed") return fail(data.message ?? "불러오기 실패");
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(worker);
    };
  });
  return loading;
}

/** 휴대폰 키보드가 바꾼 따옴표와 빈칸을 되돌린다 */
export const cleanCode = (code: string) => code.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\u00a0/g, " ").trimEnd();

/** 띄어쓰기, 주석, 빈 줄, 따옴표 종류는 달라도 같은 코드로 본다 */
const toBare = (code: string) =>
  cleanCode(code)
    .split("\n")
    .map((line) => line.replace(/#.*$/, "").replace(/\s+/g, "").replace(/"/g, "'"))
    .filter(Boolean)
    .join("\n");

export const isSameCode = (written: string, key: string) => toBare(written) === toBare(key);

function runGrade(worker: Worker, { setup = "", check }: AiceItem, code: string): Promise<AiceResult> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      // 끝나지 않는 코드에 갇혔으니 버리고 다음에 새로 띄운다
      worker.terminate();
      loading = null;
      resolve({ isCorrect: false, message: "너무 오래 걸려서 멈췄어요. 끝나지 않는 반복문이 있는지 보세요." });
    }, RUN_LIMIT_MS);
    worker.onmessage = ({ data }: MessageEvent<{ type: string; result: AiceResult }>) => {
      if (data.type !== "graded") return;
      window.clearTimeout(timer);
      resolve(data.result);
    };
    worker.postMessage({ setup, code, check });
  });
}

/** 쓴 코드를 실제로 돌려 채점한다. 외울 코드와 달라도 결과가 맞으면 정답 */
export async function gradeAice(item: AiceItem, written: string): Promise<AiceResult> {
  const code = cleanCode(written);
  try {
    return await runGrade(await loadPython(), item, code);
  } catch (error) {
    console.error("파이썬 불러오기 실패:", error);
    const isCorrect = isSameCode(code, item.key);
    return { isCorrect, isTextOnly: true, message: isCorrect ? "" : "파이썬을 불러오지 못해 외울 코드와 글자만 견줬어요. 다른 곳이 있어요." };
  }
}

/** 크롬·엣지·삼성 인터넷이 "설치할 수 있음"을 알릴 때 보내는 이벤트 (표준 타입에 없음) */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let savedEvent: InstallPromptEvent | null = null;
let isInstalled = false;
const subscribers = new Set<() => void>();

function notify() {
  subscribers.forEach((callback) => callback());
}

/**
 * 이벤트는 페이지를 연 직후 한 번만 온다. 버튼이 그려지기 전에 지나갈 수 있어
 * 앱이 시작할 때(main.tsx) 듣기 시작하고 받아 둔다.
 */
export function listenForInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    savedEvent = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    savedEvent = null;
    isInstalled = true;
    notify();
  });
}

export function subscribeInstall(callback: () => void) {
  subscribers.add(callback);
  return () => {
    subscribers.delete(callback);
  };
}

/** 이미 설치한 앱으로 열었거나 방금 설치했는가 */
export function getIsInstalled(): boolean {
  const isIosApp = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isInstalled || isIosApp || window.matchMedia("(display-mode: standalone)").matches;
}

/** 설치 창을 띄운다. 브라우저가 지원하지 않으면 false — 직접 설치하는 방법을 안내해야 한다 */
export async function openInstallPrompt(): Promise<boolean> {
  if (!savedEvent) return false;
  const event = savedEvent;
  // 한 번 띄운 이벤트는 다시 쓸 수 없다
  savedEvent = null;
  await event.prompt();
  await event.userChoice;
  return true;
}

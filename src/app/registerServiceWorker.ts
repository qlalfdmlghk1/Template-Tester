/** 설치한 앱이 인터넷 없이도 열리게 한다 (public/sw.js). 개발 서버에서는 예전 파일이 남지 않게 켜지 않는다 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("서비스 워커 등록 실패:", error);
    });
  });
}

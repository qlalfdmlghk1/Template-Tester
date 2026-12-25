// 화면(HTML)은 늘 새것을 먼저 받고, 인터넷이 없을 때만 저장해 둔 것을 쓴다 — 배포하면 바로 새 버전이 보인다.
// /assets 파일은 이름에 해시가 있어 내용이 바뀌지 않으므로 저장해 둔 것을 먼저 쓴다.
// Firebase·AI 요청은 다른 주소라 건드리지 않는다.
const CACHE = "build-up-v2";
const LOGO = "/build-up.svg";
const MAX_ENTRIES = 150;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(["/", LOGO])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE && /^(upsolve|build-up)-/.test(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function openPage(event) {
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put("/", copy)));
    }
    return response;
  } catch (error) {
    const saved = await caches.match("/");
    if (saved) return saved;
    throw error;
  }
}

async function openAsset(event) {
  const saved = await caches.match(event.request);
  if (saved) return saved;

  const response = await fetch(event.request);
  // 지난 배포의 파일을 찾으면 서버가 HTML을 돌려준다 — 그걸 저장하면 화면이 계속 깨진다
  const isHtml = (response.headers.get("content-type") || "").includes("text/html");
  if (response.ok && !isHtml) {
    const copy = response.clone();
    event.waitUntil(
      caches.open(CACHE).then(async (cache) => {
        await cache.put(event.request, copy);
        const assets = (await cache.keys()).filter((request) => new URL(request.url).pathname.startsWith("/assets/"));
        await Promise.all(assets.slice(0, Math.max(0, assets.length - MAX_ENTRIES)).map((request) => cache.delete(request)));
      }),
    );
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") event.respondWith(openPage(event));
  else if (url.pathname.startsWith("/assets/")) event.respondWith(openAsset(event));
  else if (url.pathname === LOGO) event.respondWith(fetch(request).catch(() => caches.match(LOGO)));
});

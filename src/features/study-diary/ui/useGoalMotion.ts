import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "goal-motion-played-on";
const CRUMB_COLORS = ["#FFF6E3", "#FFC94D", "#FF9E8A", "#7BC8A4", "#FFFFFF"];
const CRUMB_COUNT = 16;

/** 휴대폰이나 PC에서 "동작 줄이기"를 켰는지 */
const isReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 매일 여는 화면이라 하루에 처음 열 때만 움직인다 */
function shouldPlay(todayKey: string): boolean {
  if (isReduced()) return false;
  try {
    return localStorage.getItem(STORAGE_KEY) !== todayKey;
  } catch {
    return false;
  }
}

function markPlayed(todayKey: string) {
  try {
    localStorage.setItem(STORAGE_KEY, todayKey);
  } catch {
    // 저장할 수 없는 브라우저에서는 shouldPlay도 막혀 움직이지 않는다
  }
}

// 이 화면을 열 때만 내려받는다
const loadGsap = async () => (await import("gsap")).gsap;
type Gsap = Awaited<ReturnType<typeof loadGsap>>;
type Timeline = ReturnType<Gsap["timeline"]>;

/** 지우개가 카드 왼쪽 끝에서 오늘 자리까지 통통 걸어오고, 단계가 차례로 튀어나온다 */
function walkIn(gsap: Gsap, root: HTMLElement): Timeline {
  const walker = root.querySelector<HTMLElement>("[data-motion=walker]");
  const timeline = gsap.timeline();
  if (!walker) return timeline;
  const card = walker.closest("section") ?? root;
  const distance = walker.getBoundingClientRect().right - card.getBoundingClientRect().left;
  const steps = distance > 300 ? 8 : 5;
  const duration = steps * 0.17;
  return timeline
    .from(walker, { x: -distance, duration, ease: "none" }, 0)
    .fromTo("[data-motion=body]", { y: 0, rotation: -7 }, { y: -9, rotation: 7, duration: duration / steps / 2, ease: "power1.out", repeat: steps * 2 - 1, yoyo: true, transformOrigin: "50% 100%" }, 0)
    .to("[data-motion=body]", { rotation: 0, y: 0, duration: 0.15 })
    .from("[data-motion=bar]", { scaleX: 0, transformOrigin: "0% 50%", duration, ease: "none" }, 0)
    .from("[data-motion=stop]", { scale: 0, duration: 0.45, ease: "back.out(2.5)", stagger: 0.13 }, duration * 0.5);
}

/** 동그라미가 0부터 차오르고 숫자도 함께 올라간다 */
function fillRings(gsap: Gsap, group: Element): Timeline {
  const timeline = gsap.timeline({ paused: true });
  group.querySelectorAll<SVGCircleElement>("[data-ring=value]").forEach((ring, index) => {
    const full = ring.getAttribute("stroke-dasharray") ?? "";
    timeline.fromTo(ring, { attr: { "stroke-dasharray": `0 ${full.split(" ")[1]}` } }, { attr: { "stroke-dasharray": full }, duration: 0.9, ease: "back.out(1.4)" }, index * 0.1);
  });
  group.querySelectorAll<HTMLElement>("[data-motion=count]").forEach((element, index) => {
    const text = element.textContent ?? "";
    const counter = { value: 0 };
    element.textContent = "0%";
    timeline.to(
      counter,
      {
        value: parseFloat(text),
        duration: 0.8,
        ease: "power2.out",
        onUpdate: () => void (element.textContent = `${Math.round(counter.value)}%`),
        onComplete: () => void (element.textContent = text),
      },
      index * 0.1,
    );
  });
  return timeline;
}

/** 지우개 가루가 톡 터졌다가 떨어진다 */
function burst(gsap: Gsap, target: HTMLElement) {
  const crumbs = Array.from({ length: CRUMB_COUNT }, (_, index) => {
    const crumb = document.createElement("span");
    crumb.style.cssText = `position:absolute;left:50%;top:50%;width:${index % 3 === 0 ? 12 : 7}px;height:7px;border-radius:4px;pointer-events:none;background:${CRUMB_COLORS[index % CRUMB_COLORS.length]}`;
    crumb.setAttribute("aria-hidden", "true");
    return crumb;
  });
  target.append(...crumbs);
  gsap
    .timeline({ onComplete: () => crumbs.forEach((crumb) => crumb.remove()) })
    .to(crumbs, { x: () => gsap.utils.random(-70, 70), y: () => gsap.utils.random(-75, -20), rotation: () => gsap.utils.random(-180, 180), duration: 0.4, ease: "power2.out" })
    .to(crumbs, { y: "+=80", opacity: 0, duration: 0.6, ease: "power1.in" });
}

/** 전체 계획 화면의 움직임. GSAP을 못 불러와도 화면은 그대로 보인다 */
export function useGoalMotion(todayKey: string) {
  const rootRef = useRef<HTMLDivElement>(null);
  const timelines = useRef<Timeline[]>([]);
  const [isPlaying] = useState(() => shouldPlay(todayKey));
  // 다 그려진 화면이 번쩍 보였다가 0으로 돌아가지 않게, 준비될 때까지 가려 둔다
  const [isWaiting, setIsWaiting] = useState(isPlaying);

  /** 움직이던 것을 끝 모습으로 바로 옮긴다 */
  const finish = useCallback(() => {
    timelines.current.forEach((timeline) => timeline.progress(1).kill());
    timelines.current = [];
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!isPlaying || !root) return;
    let isActive = true;
    let observer: IntersectionObserver | undefined;

    loadGsap()
      .then((gsap) => {
        if (!isActive) return;
        markPlayed(todayKey);
        const groups = new Map([...root.querySelectorAll("[data-motion=rings]")].map((group) => [group, fillRings(gsap, group)]));
        gsap.context(() => timelines.current.push(walkIn(gsap, root)), root);
        timelines.current.push(...groups.values());
        // 아래에 있는 동그라미는 화면에 들어올 때 차오른다
        observer = new IntersectionObserver(
          (entries) =>
            entries.forEach(({ isIntersecting, target }) => {
              if (!isIntersecting) return;
              groups.get(target)?.play();
              observer?.unobserve(target);
            }),
          { threshold: 0.25 },
        );
        groups.forEach((_, group) => observer!.observe(group));
      })
      .catch((error) => console.error("움직임 불러오기 실패:", error))
      .finally(() => isActive && setIsWaiting(false));

    return () => {
      isActive = false;
      observer?.disconnect();
      finish();
    };
  }, [isPlaying, todayKey, finish]);

  const celebrate = useCallback((target: HTMLElement) => {
    if (isReduced()) return;
    loadGsap()
      .then((gsap) => {
        gsap.fromTo(target, { scale: 0.6 }, { scale: 1, duration: 0.6, ease: "elastic.out(1.1, 0.4)" });
        burst(gsap, target);
      })
      .catch((error) => console.error("움직임 불러오기 실패:", error));
  }, []);

  return { rootRef, isWaiting, finish, celebrate };
}

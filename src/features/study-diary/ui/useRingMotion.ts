import { useCallback, useEffect, useRef, useState } from "react";
import { isMotionReduced, loadGsap } from "./gsap";
import type { Gsap, Timeline } from "./gsap";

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

/** 동그라미가 화면에 들어올 때 차오른다. GSAP을 못 불러와도 화면은 그대로 보인다 */
export function useRingMotion() {
  const rootRef = useRef<HTMLDivElement>(null);
  const timelines = useRef<Timeline[]>([]);
  // 다 그려진 화면이 번쩍 보였다가 0으로 돌아가지 않게, 준비될 때까지 가려 둔다
  const [isWaiting, setIsWaiting] = useState(() => !isMotionReduced());

  /** 움직이던 것을 끝 모습으로 바로 옮긴다 */
  const finish = useCallback(() => {
    timelines.current.forEach((timeline) => timeline.progress(1).kill());
    timelines.current = [];
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (isMotionReduced() || !root) return;
    let isActive = true;
    let observer: IntersectionObserver | undefined;

    loadGsap()
      .then((gsap) => {
        if (!isActive) return;
        const groups = new Map([...root.querySelectorAll("[data-motion=rings]")].map((group) => [group, fillRings(gsap, group)]));
        timelines.current.push(...groups.values());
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
  }, [finish]);

  return { rootRef, isWaiting, finish };
}

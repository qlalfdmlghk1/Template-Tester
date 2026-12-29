import type { Gsap, Timeline } from "./gsap";

const CONFETTI_COLORS = ["#FFF6E3", "#FFC94D", "#FF9E8A", "#7BC8A4", "#FFFFFF", "#FF7A2F"];

export interface Point {
  x: number;
  y: number;
}

/** 해가 뜨고 블록이 솟은 다음, 지우개가 한 칸씩 밟고 올라간다 */
export function playIntro(gsap: Gsap, root: HTMLElement, path: Point[]): Timeline {
  const select = gsap.utils.selector(root);
  const hop = gsap.utils.clamp(0.08, 0.26, 1.7 / path.length);
  const end = path[path.length - 1];
  const start = 0.75;
  const timeline = gsap
    .timeline()
    .from(select("[data-scene=sun]"), { y: 130, duration: 1.6, ease: "power2.out" }, 0)
    .from(select("[data-scene=peak]"), { y: 90, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 }, 0.1)
    .from(select("[data-scene=block]"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.55, ease: "back.out(1.6)", stagger: 0.025 }, 0.15)
    .from(select("[data-scene=flag]"), { scale: 0, transformOrigin: "0% 100%", duration: 0.7, ease: "elastic.out(1, 0.5)" }, 0.8)
    .fromTo(select("[data-scene=comet]"), { x: 0, y: 0, opacity: 0 }, { keyframes: [{ x: -90, y: 32, opacity: 1, duration: 0.3 }, { x: -200, y: 72, opacity: 0, duration: 0.4 }], ease: "none" }, 0.5);

  // 지우개는 이미 끝 자리에 그려져 있어, 거기서 떨어진 만큼으로 옮긴다
  const climber = select("[data-scene=climber]");
  timeline.set(climber, { x: path[0].x - end.x - 70, y: path[0].y - end.y }, 0).to(climber, { x: path[0].x - end.x, duration: 0.35, ease: "power1.out" }, start);
  const lits = select("[data-scene=lit]");
  timeline.set(lits, { opacity: 0 }, 0);
  path.slice(1).forEach((point, index) => {
    const at = start + 0.35 + index * hop;
    const y = point.y - end.y;
    timeline
      .to(climber, { x: point.x - end.x, duration: hop, ease: "none" }, at)
      .to(climber, { keyframes: [{ y: y - 16, duration: hop * 0.55, ease: "power2.out" }, { y, duration: hop * 0.45, ease: "power2.in" }] }, at);
    if (lits[index]) timeline.to(lits[index], { opacity: 1, duration: 0.12 }, at + hop * 0.9);
  });
  const landed = start + 0.35 + (path.length - 1) * hop;
  if (lits.length >= path.length) timeline.to(lits.slice(path.length - 1), { opacity: 1, duration: 0.3 }, landed);
  return timeline
    .fromTo(climber, { scaleY: 1, scaleX: 1 }, { keyframes: [{ scaleY: 0.8, scaleX: 1.15, duration: 0.09 }, { scaleY: 1, scaleX: 1, duration: 0.35, ease: "elastic.out(1.2, 0.4)" }], transformOrigin: "50% 100%" }, landed)
    .from(select("[data-scene=pop]"), { scale: 0, duration: 0.5, ease: "back.out(2.4)", stagger: 0.12 }, landed);
}

/** 숫자가 0부터 올라간다. React가 다시 그릴 글자는 끝에서 그대로 돌려놓는다 */
export function countUp(gsap: Gsap, element: HTMLElement, duration: number): Timeline {
  const text = element.textContent ?? "";
  const counter = { value: 0 };
  element.textContent = "0%";
  return gsap.timeline().to(counter, {
    value: parseFloat(text),
    duration,
    ease: "power2.out",
    onUpdate: () => void (element.textContent = `${Math.round(counter.value)}%`),
    onComplete: () => void (element.textContent = text),
  });
}

/** 깃발에서 색종이가 쏟아진다 */
export function celebrate(gsap: Gsap, root: HTMLElement, { x, y }: Point, count = 44) {
  const { random } = gsap.utils;
  const papers = Array.from({ length: count }, (_, index) => {
    const paper = document.createElement("span");
    paper.setAttribute("aria-hidden", "true");
    paper.style.cssText = `position:absolute;z-index:20;left:${x}px;top:${y}px;width:${index % 3 === 0 ? 14 : 8}px;height:8px;border-radius:3px;pointer-events:none;background:${CONFETTI_COLORS[index % CONFETTI_COLORS.length]}`;
    return paper;
  });
  root.append(...papers);
  gsap
    .timeline({ onComplete: () => papers.forEach((paper) => paper.remove()) })
    .to(papers, { x: () => random(-240, 90), y: () => random(-170, 10), rotation: () => random(-360, 360), duration: 0.6, ease: "power3.out" })
    .to(papers, { y: "+=220", rotation: "+=180", opacity: 0, duration: 1.1, ease: "power1.in" });
}

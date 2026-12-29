/** 휴대폰이나 PC에서 "동작 줄이기"를 켰는지 */
export const isMotionReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 움직이는 화면을 열 때만 내려받는다 */
export const loadGsap = async () => (await import("gsap")).gsap;
export type Gsap = Awaited<ReturnType<typeof loadGsap>>;
export type Timeline = ReturnType<Gsap["timeline"]>;

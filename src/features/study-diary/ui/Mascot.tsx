import { cn } from "@/shared/lib/cn";

export type MascotMood = "ready" | "focus" | "done" | "rest";

const INK = "#3B2A20";
/** 배경에 바로 닿는 팔다리는 밝은·어두운 화면 모두에서 보이는 중간색 */
const LIMB = "#9A7B68";
const CHEEK = "#FF9E8A";

/** 감은 눈은 웃을 때 위로, 잘 때 아래로 휜다 */
const EYES: Record<MascotMood, string> = {
  ready: "",
  focus: "",
  done: "M33 33q4-5 8 0M55 33q4-5 8 0",
  rest: "M33 32q4 4 8 0M55 32q4 4 8 0",
};

const MOUTH: Record<MascotMood, string> = {
  ready: "M44 38q4 4 8 0",
  focus: "M46 40h4",
  done: "M43 37q5 8 10 0z",
  rest: "M46 40q2 1.5 4 0",
};

interface MascotProps {
  mood: MascotMood;
  className?: string;
}

/** 틀린 답을 지우고 다시 풀게 돕는 지우개. 장식이라 스크린리더에는 숨긴다 */
export function Mascot({ mood, className }: MascotProps) {
  const isAwake = mood === "ready" || mood === "focus";

  return (
    <svg viewBox="0 0 96 88" aria-hidden="true" className={cn("overflow-visible", mood === "done" && "motion-safe:animate-hop", className)}>
      <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <g stroke={LIMB}>
          <path d="M39 80v6M57 80v6" />
          {mood === "done" ? <path d="M22 54q-9-4-10-13M74 54q9-4 10-13" /> : <path d="M22 56q-7 3-7 10" />}
          {(mood === "ready" || mood === "rest") && <path d="M74 56q7 3 7 10" />}
        </g>
        <path d="M22 26q0-14 14-14h24q14 0 14 14v24H22z" fill="#FFF6E3" />
        <path d="M22 50h52v22q0 9-9 9H31q-9 0-9-9z" fill="#FFA45C" />
        <path d="M22 60h52" stroke="#fff" strokeWidth="5" strokeLinecap="butt" />
        <path d="M22 50h52v22q0 9-9 9H31q-9 0-9-9z" />
        {!isAwake && <path d={EYES[mood]} />}
        <path d={MOUTH[mood]} fill={mood === "done" ? CHEEK : "none"} strokeWidth="2.5" />
      </g>
      {isAwake && (
        <g fill={INK}>
          <circle cx="37" cy={mood === "focus" ? 33 : 31} r="3.5" />
          <circle cx="59" cy={mood === "focus" ? 33 : 31} r="3.5" />
        </g>
      )}
      <g fill={CHEEK} opacity="0.75">
        <ellipse cx="30" cy="39" rx="4" ry="2.5" />
        <ellipse cx="66" cy="39" rx="4" ry="2.5" />
      </g>
      {mood === "focus" && (
        <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M80 34l8 4-12 25-8 5 0-9z" fill="#FFC94D" />
          <path d="M74 56l5 3" fill="none" strokeWidth="3" />
        </g>
      )}
      {mood === "done" && (
        <path d="M10 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM85 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFC94D" />
      )}
      {mood === "rest" && (
        <path d="M78 24h8l-8 9h8M89 8h5l-5 6h5" fill="none" className="stroke-primary" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

/** 공부한 날에 찍는 웃는 얼굴 도장 */
export function SmileStamp() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="w-full h-full">
      <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 18q3-4 6 0M24 18q3-4 6 0M15 24q5 6 10 0" />
      </g>
      <g fill={CHEEK}>
        <ellipse cx="9.5" cy="23.5" rx="2.5" ry="1.7" />
        <ellipse cx="30.5" cy="23.5" rx="2.5" ry="1.7" />
      </g>
    </svg>
  );
}

/** 쉬어 간 날에 두는 잠든 얼굴 */
export function RestStamp() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="w-full h-full">
      <path d="M10 18q3 3 6 0M24 18q3 3 6 0M17 26h6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

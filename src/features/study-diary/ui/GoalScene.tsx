import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { useMediaQuery } from "@/shared/lib/useMediaQuery";
import { formatPercent } from "../model/dailyProgress";
import { MILESTONES } from "../model/horizon";
import type { Climb } from "../model/horizon";
import { formatDay } from "../model/pace";
import { Mascot } from "./Mascot";
import { isMotionReduced, loadGsap } from "./gsap";
import type { Timeline } from "./gsap";
import { celebrate, countUp, playIntro } from "./sceneMotion";
import type { Point } from "./sceneMotion";

const BLOCKS = 20;
const PER_BLOCK = 100 / BLOCKS;
/** 단계를 끝내고 다음 산으로 넘어가기 전에 축하하는 시간 */
const CELEBRATE_MS = 2000;

/** 단계를 끝낼수록 하늘이 밝아진다: 새벽, 해돋이, 아침 */
const SKIES = ["linear-gradient(#1B1238, #4B2262 48%, #C44E4A 78%, #FF9A4D)", "linear-gradient(#2C2668, #8A3F7E 48%, #E86A4C 78%, #FFB35C)", "linear-gradient(#1D4C97, #3F78BD 52%, #E59A6A 82%, #FFD08A)"];
const GROUND = "#241030";

const STARS = Array.from({ length: 26 }, (_, index) => ({ left: (index * 61.8 + 7) % 100, top: ((index * index * 7.3 + index * 3) % 56) + 2, size: index % 4 === 0 ? 3 : 2, delay: (index % 7) * 0.45 }));

/** 화면 너비에 맞춘 장면의 크기 */
const getScene = (isWide: boolean) => {
  const [width, height, left, right, top, bottom] = isWide ? [1120, 330, 120, 130, 110, 300] : [360, 250, 50, 62, 104, 226];
  const step = (width - left - right) / BLOCKS;
  // 첫 블록도 쌓은 티가 나게 조금 높은 데서 시작한다
  const base = isWide ? 34 : 20;
  const rise = (bottom - top - base) / BLOCKS;
  return { width, height, left, top, bottom, step, base, rise, summit: width - right };
};
type Scene = ReturnType<typeof getScene>;

const getFilled = (percent: number) => Math.floor(percent / PER_BLOCK + 1e-6);

/** 블록을 몇 개 밟았을 때 지우개 발이 닿는 자리 */
const getFoot = (scene: Scene, count: number): Point =>
  count === 0 ? { x: scene.left / 2 + 4, y: scene.bottom } : { x: scene.left + (count - 0.5) * scene.step, y: scene.bottom - scene.base - count * scene.rise };

function Flag({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0V${-size}`} stroke="#FFF6E3" strokeWidth={size / 14} strokeLinecap="round" />
      <path d={`M1 ${-size}h${size * 0.62}l${-size * 0.16} ${size * 0.2} ${size * 0.16} ${size * 0.2}h${-size * 0.62}z`} fill={color} className="motion-safe:animate-wave" style={{ transformBox: "fill-box", transformOrigin: "0% 50%" }} />
    </g>
  );
}

/** 앞으로 올라야 할 산들. 멀리 흐리게 보인다 */
function Peaks({ scene, index }: { scene: Scene; index: number }) {
  const rest = MILESTONES.slice(index + 1);
  const isWide = scene.width > 400;
  return rest.map(({ id, label }, order) => {
    const isLast = order === rest.length - 1;
    const x = scene.width * (rest.length === 1 ? 0.36 : isLast ? 0.46 : 0.2);
    const peak = scene.height * (isLast ? 0.24 : 0.42);
    const half = scene.width * (isLast ? 0.24 : 0.17);
    return (
      <g key={id} data-scene="peak">
        <path d={`M${x - half} ${scene.bottom}L${x} ${peak}L${x + half} ${scene.bottom}z`} fill={isLast ? "#6B3470" : "#552A66"} />
        <path d={`M${x} ${peak}l${half * 0.16} ${(scene.bottom - peak) * 0.16}l${-half * 0.1} ${-6}l${-half * 0.07} 8l${-half * 0.08} -7l${-half * 0.07} 5z`} fill="#FFE3D0" opacity={0.85} />
        <Flag x={x} y={peak + 1} size={isWide ? 34 : 22} color="#FFC94D" />
        <text x={x} y={peak + (scene.bottom - peak) * (isWide ? 0.36 : 0.42)} textAnchor="middle" fontSize={isWide ? 17 : 13} fontWeight={600} fill="#FFF6E3">
          {label}
        </text>
      </g>
    );
  });
}

function Blocks({ scene, percent, target }: { scene: Scene; percent: number; target: number }) {
  const { left, bottom, step, base, rise } = scene;
  const filled = getFilled(percent);
  const partial = (percent - filled * PER_BLOCK) / PER_BLOCK;
  const targetIndex = Math.min(BLOCKS, Math.ceil(target / PER_BLOCK - 1e-6)) - 1;
  const gap = step * 0.12;
  return Array.from({ length: BLOCKS }, (_, index) => {
    const height = base + (index + 1) * rise;
    const box = { x: left + index * step + gap / 2, width: step - gap, rx: Math.min(5, step / 5) };
    const part = index < filled ? 1 : index === filled ? partial : 0;
    const isPlanned = index >= filled && index <= targetIndex;
    return (
      <g key={index} data-scene="block">
        <rect {...box} y={bottom - height} height={height} fill="#FFF6E3" fillOpacity={isPlanned ? 0.4 : 0.2} />
        {part > 0 && <rect {...box} data-scene="lit" y={bottom - height * part} height={height * part} fill="url(#goal-block)" />}
        {isPlanned && <rect {...box} y={bottom - height} height={height} fill="none" stroke="#FFC94D" strokeWidth={1.5} strokeDasharray="4 3" />}
      </g>
    );
  });
}

interface GoalSceneProps {
  climb: Climb;
  doneIds: string[];
  isBehind: boolean;
  onToggle: (id: string) => void;
  /** 하늘 위에 적을 장기 목표 */
  children: ReactNode;
}

/** 공부한 만큼 블록이 쌓이고, 지우개가 그 계단을 밟고 다음 목표의 깃발까지 올라간다 */
export function GoalScene({ climb: current, doneIds, isBehind, onToggle, children }: GoalSceneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const timeline = useRef<Timeline | null>(null);
  // 단계를 끝내면 다음 산으로 넘어가기 전에 꼭대기에서 축하한다
  const [finished, setFinished] = useState<Climb | null>(null);
  const [cheer, setCheer] = useState<{ count: number; text: string } | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const [isWaiting, setIsWaiting] = useState(() => !isMotionReduced());
  const scene = getScene(useMediaQuery("(min-width: 768px)"));

  const climb = finished ?? current;
  const { index, milestone, percent, target, todayGain, daysLeft, isAllDone } = climb;
  const filled = getFilled(percent);
  const foot = getFoot(scene, filled);
  const overall = (index + percent / 100) / MILESTONES.length;
  const isTop = isAllDone || finished !== null;

  // 산이 바뀔 때마다 처음부터 오른다. 진도만 바뀌면 그 자리에서 옮겨 간다
  const latest = useRef({ filled, scene });
  useLayoutEffect(() => {
    latest.current = { filled, scene };
  });
  useEffect(() => {
    const root = sceneRef.current;
    if (!root || isMotionReduced()) return;
    let isActive = true;
    loadGsap()
      .then((gsap) => {
        if (!isActive) return;
        const { filled: count, scene: size } = latest.current;
        const scale = root.clientWidth / size.width;
        const path = Array.from({ length: count + 1 }, (_, step) => getFoot(size, step)).map(({ x, y }) => ({ x: x * scale, y: y * scale }));
        const intro = playIntro(gsap, root, path);
        const counter = root.parentElement?.querySelector<HTMLElement>("[data-scene=count]");
        if (counter) intro.add(countUp(gsap, counter, 1.4), 0.4);
        timeline.current = intro;
      })
      .catch((error) => console.error("움직임 불러오기 실패:", error))
      .finally(() => isActive && setIsWaiting(false));
    return () => {
      isActive = false;
      timeline.current?.progress(1).kill();
      timeline.current = null;
    };
  }, [index]);

  useEffect(() => {
    if (!cheer) return;
    const timer = setTimeout(() => setCheer(null), CELEBRATE_MS + 200);
    return () => clearTimeout(timer);
  }, [cheer]);

  useEffect(() => {
    if (!finished) return;
    const timer = setTimeout(() => setFinished(null), CELEBRATE_MS);
    return () => clearTimeout(timer);
  }, [finished]);

  const toNext = (filled + 1) * PER_BLOCK - percent;
  const cheers = [
    ...(percent < 100 ? [`${formatPercent(Math.max(0.1, toNext))}%만 더 하면 다음 블록!`] : ["이제 깃발만 꽂으면 돼요!"]),
    ...(daysLeft > 0 && !isTop ? [`${milestone.label}까지 ${daysLeft}일!`] : []),
    "어제의 나보다 한 칸 위!",
  ];
  const handleTap = () => {
    setCheer({ count: tapCount, text: isTop ? "해냈어요!" : cheers[tapCount % cheers.length] });
    setTapCount(tapCount + 1);
  };

  const handleToggle = (id: string) => {
    timeline.current?.progress(1);
    if (!doneIds.includes(id) && id === current.milestone.id) {
      const isLast = current.index === MILESTONES.length - 1;
      setCheer({ count: tapCount, text: isLast ? "해냈어요!!" : `${current.milestone.label} 완료!` });
      setFinished({ ...current, percent: 100, target: 100 });
      const root = sceneRef.current;
      if (root && !isMotionReduced()) {
        const scale = root.clientWidth / scene.width;
        loadGsap()
          .then((gsap) => celebrate(gsap, root, { x: (scene.summit + 24) * scale, y: (scene.top - 30) * scale }, isLast ? 90 : 44))
          .catch((error) => console.error("움직임 불러오기 실패:", error));
      }
    } else {
      setFinished(null);
    }
    onToggle(id);
  };

  const flagSize = scene.width > 400 ? 84 : 52;

  return (
    <section aria-label="장기 목표" className="relative overflow-hidden rounded-lg shadow-card text-white" style={{ background: GROUND }}>
      <div aria-hidden="true" className="absolute inset-0 bottom-24" style={{ background: SKIES[index] }}>
        {index < 2 &&
          STARS.map(({ left, top, size, delay }) => (
            <span key={`${left}-${top}`} className="absolute rounded-full bg-white opacity-80 motion-safe:animate-twinkle" style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }} />
          ))}
      </div>

      <div className="relative z-10 p-5 pb-0 sm:p-7 sm:pb-0">
        {children}
        <div className="flex items-end justify-between gap-3 mt-5">
          <div>
            <p className="text-sm font-semibold">{isAllDone ? "꼭대기에 올랐어요" : `${milestone.label}까지 올라온 만큼`}</p>
            <p className="flex items-end gap-2 mt-1">
              <strong data-scene="count" className="text-5xl sm:text-6xl font-bold leading-none tracking-tight tabular-nums">{`${formatPercent(Math.round(percent))}%`}</strong>
              {todayGain > 0 && !isTop && <span className="px-2 py-1 text-sm font-bold rounded-sm bg-yellow-400 text-[#3B2A20]">오늘 +{formatPercent(todayGain)}%</span>}
            </p>
          </div>
          {!isTop && (
            <p className="shrink-0 text-right">
              <span className="block text-sm">{formatDay(milestone.dateKey)}</span>
              <strong className="text-2xl sm:text-3xl font-bold leading-none tabular-nums">{daysLeft > 0 ? `D-${daysLeft}` : daysLeft === 0 ? "D-Day" : `${-daysLeft}일 지남`}</strong>
            </p>
          )}
        </div>
      </div>

      <div ref={sceneRef} className={cn("relative", isWaiting && "[&_[data-scene]]:opacity-0")}>
        <svg key={index} viewBox={`0 0 ${scene.width} ${scene.height}`} aria-hidden="true" className="block w-full overflow-visible">
          <defs>
            <linearGradient id="goal-block" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFD35C" />
              <stop offset="1" stopColor="#FF7A2F" />
            </linearGradient>
            <radialGradient id="goal-sun">
              <stop offset="0" stopColor="#FFE9B0" stopOpacity="0.9" />
              <stop offset="0.35" stopColor="#FFC46B" stopOpacity="0.45" />
              <stop offset="1" stopColor="#FFC46B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g data-scene="sun">
            <g transform={`translate(${scene.width * 0.68} ${scene.bottom - 40 - overall * (scene.bottom - 60)})`}>
              <circle r={scene.height * 0.62} fill="url(#goal-sun)" />
              <circle r={scene.height * 0.13} fill="#FFE9B0" />
            </g>
          </g>
          {index < 2 && <path data-scene="comet" d={`M${scene.width * 0.92} 10l46 -17`} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0} />}
          <Peaks scene={scene} index={index} />
          <path d={`M0 ${scene.bottom}H${scene.width}V${scene.height + 2}H0z`} fill={GROUND} />
          <g data-scene="block">
            <rect x={scene.summit} y={scene.top} width={scene.width - scene.summit + 8} height={scene.bottom - scene.top} rx={5} fill={isTop ? "url(#goal-block)" : "#FFF6E3"} fillOpacity={isTop ? 1 : 0.3} />
          </g>
          <Blocks scene={scene} percent={percent} target={target} />
          <g data-scene="flag">
            <Flag x={scene.summit + (scene.width > 400 ? 40 : 18)} y={scene.top} size={flagSize} color={isTop ? "#7BC8A4" : "#FF5A36"} />
          </g>
        </svg>

        <div className="absolute z-30 w-0 h-0 motion-safe:transition-[left,top] motion-safe:duration-700" style={{ left: `${(foot.x / scene.width) * 100}%`, top: `${(foot.y / scene.height) * 100}%` }}>
          <div data-scene="climber" className="absolute bottom-0 -left-6 md:-left-9 w-12 md:w-[72px]">
            <button type="button" onClick={handleTap} aria-label="지우개에게 응원받기" className="block w-full rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <Mascot key={cheer?.count} mood={isTop || cheer ? "done" : isBehind ? "focus" : "ready"} className="w-full h-auto" />
            </button>
            <p role="status" className={cn("absolute bottom-full mb-2 whitespace-nowrap", foot.x < scene.width * 0.3 ? "left-0" : foot.x > scene.width * 0.65 ? "right-0" : "left-1/2 -translate-x-1/2")}>
              {cheer && <span className="block px-3 py-1.5 text-sm font-semibold rounded-md bg-surface text-text">{cheer.text}</span>}
            </p>
          </div>
        </div>
      </div>

      <ol className="relative z-10 grid grid-cols-3 gap-1 px-3 pt-1 pb-5 list-none sm:px-7" style={{ background: GROUND }}>
        {MILESTONES.map(({ id, label, dateKey }, order) => {
          const isDone = doneIds.includes(id);
          const isCurrent = !isDone && id === current.milestone.id;
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={isDone}
                aria-label={`${label}, ${formatDay(dateKey)}, 끝냈으면 누르기`}
                onClick={() => handleToggle(id)}
                className="flex flex-col items-center w-full py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span className={cn("flex items-center justify-center w-9 h-9 rounded-full border-2 text-sm font-bold", isDone ? "border-yellow-400 bg-yellow-400 text-[#3B2A20]" : isCurrent ? "border-yellow-400 text-yellow-400" : "border-[#FFFFFF80]")}>
                  {isDone ? <AppIcon name="check" size={18} /> : order + 1}
                </span>
                <span className="mt-1.5 text-sm font-bold whitespace-nowrap">{label}</span>
                <span className="text-sm whitespace-nowrap">{formatDay(dateKey)}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

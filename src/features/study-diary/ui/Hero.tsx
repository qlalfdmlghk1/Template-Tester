import type { ReactNode } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { cn } from "@/shared/lib/cn";
import { Mascot } from "./Mascot";
import type { MascotMood } from "./Mascot";

/** 오늘이거나 공부한 날은 진하게, 앞으로 할 날은 연하게, 쉰 날은 회색으로 */
export type HeroTone = "solid" | "soft" | "muted";

const TONES: Record<HeroTone, string> = {
  solid: "bg-hero text-hero-ink",
  soft: "bg-brand-soft text-text",
  muted: "bg-gray-100 text-text",
};

interface HeroProps {
  mood: MascotMood;
  tone?: HeroTone;
  ariaLabel?: string;
  eyebrow: string;
  title: string;
  detail?: ReactNode;
  steps?: ReactNode;
  children: ReactNode;
}

/** 고른 날의 할 일 카드. 어느 날을 골라도 같은 자리에서 색과 표정만 바뀐다 */
export function Hero({ mood, tone = "solid", ariaLabel = "오늘 할 일", eyebrow, title, detail, steps, children }: HeroProps) {
  return (
    <section aria-label={ariaLabel} className={cn("flex flex-col min-h-[256px] p-5 sm:p-6 rounded-lg shadow-card", TONES[tone])}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <AppIcon name="clock" size={16} className="shrink-0" />
            {eyebrow}
          </p>
          <h2 className={cn("mt-1 text-2xl leading-snug font-bold tracking-tight", tone === "solid" ? "text-hero-ink" : "text-text")}>{title}</h2>
          {detail && <div className="mt-1 text-base font-semibold">{detail}</div>}
        </div>
        <Mascot mood={mood} className="shrink-0 w-20 sm:w-24" />
      </div>
      {steps}
      <div className="flex flex-wrap items-center gap-2 mt-auto pt-5">{children}</div>
    </section>
  );
}

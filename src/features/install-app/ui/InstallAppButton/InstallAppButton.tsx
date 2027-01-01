import { useState, useSyncExternalStore } from "react";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { AppIconButton } from "@/shared/ui/atoms/AppIconButton";
import { AppModal } from "@/shared/ui/molecules/AppModal";
import { getInstallGuide } from "../../model/installGuide";
import { getIsInstalled, openInstallPrompt, subscribeInstall } from "../../model/installPrompt";

const downloadIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
  </svg>
);

interface InstallAppButtonProps {
  size?: "sm" | "lg";
  fullWidth?: boolean;
  /** 헤더처럼 좁은 곳에서는 아이콘만 보인다 */
  isIconOnly?: boolean;
  className?: string;
}

/** 앱 설치 버튼. 설치 창을 띄울 수 없는 브라우저(아이폰 등)에서는 방법을 보여준다. 설치한 앱 안에서는 숨긴다 */
export function InstallAppButton({ size = "sm", fullWidth = false, isIconOnly = false, className }: InstallAppButtonProps) {
  const isInstalled = useSyncExternalStore(subscribeInstall, getIsInstalled);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  if (isInstalled) return null;

  const guide = getInstallGuide(navigator.userAgent, navigator.maxTouchPoints);

  const handleClick = async () => {
    const isOpened = await openInstallPrompt();
    if (!isOpened) setIsGuideOpen(true);
  };

  return (
    <>
      {isIconOnly ? (
        <AppIconButton icon={downloadIcon} label="앱 설치" tooltipPlacement="bottom" onClick={handleClick} />
      ) : (
        <AppButton
          variant="outline"
          color="gray"
          size={size}
          fullWidth={fullWidth}
          iconLeft={downloadIcon}
          className={className}
          onClick={handleClick}
        >
          앱 설치
        </AppButton>
      )}

      {isGuideOpen && (
        <AppModal
          size="sm"
          title="Build-UP 앱 설치"
          description={guide.description}
          onClose={() => setIsGuideOpen(false)}
          footer={
            <AppButton fullWidth onClick={() => setIsGuideOpen(false)}>
              알겠어요
            </AppButton>
          }
        >
          <ol className="flex flex-col gap-4 py-1 list-none">
            {guide.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-base leading-relaxed text-text">
                <span className="flex items-center justify-center shrink-0 w-7 h-7 text-sm font-bold rounded-full bg-brand-soft text-brand-ink">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </AppModal>
      )}
    </>
  );
}

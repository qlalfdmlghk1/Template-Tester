import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { User } from "firebase/auth";
import { logout } from "@/features/auth/api/auth.api";
import { usePendingRequestCount } from "@/entities/friend/model/usePendingRequestCount";
import { cn } from "@/shared/lib/cn";
import { AppAvatar } from "@/shared/ui/atoms/AppAvatar";
import { useToast } from "@/shared/ui/molecules/AppToast";
import { ChevronIcon } from "./icons";

const itemClass = "flex items-center justify-between gap-2 w-full px-3 py-2.5 text-left text-sm rounded-md text-text hover:bg-brand-soft transition-colors";

function CountBadge({ count, className }: { count: number; className?: string }) {
  return <span className={cn("flex items-center justify-center min-w-[18px] h-[18px] px-1 text-xs rounded-full bg-red-500 text-white", className)}>{count}</span>;
}

/** 내 이름을 누르면 열리는 메뉴. 받은 친구 요청이 있으면 수를 보여준다 */
export default function UserMenu({ user }: { user: User }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { pendingRequestCount } = usePendingRequestCount(true);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const name = user.displayName || user.email || "내 계정";

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    setIsOpen(false);
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("로그아웃 실패:", error);
      showToast("로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.", "error");
    }
  };

  return (
    <div ref={containerRef} className="relative flex items-center shrink-0 pr-1 sm:pr-0 sm:pl-4 sm:border-l border-border">
      <button
        type="button"
        aria-label={`${name} 메뉴${pendingRequestCount > 0 ? `, 친구 요청 ${pendingRequestCount}개` : ""}`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative flex items-center gap-1 sm:gap-2 min-h-[44px] sm:min-h-0 hover:opacity-80 transition-opacity"
      >
        <AppAvatar src={user.photoURL ?? undefined} name={name} size="sm" />
        {!isOpen && pendingRequestCount > 0 && <CountBadge count={pendingRequestCount} className="absolute top-1 left-5 sm:-top-1 ring-2 ring-surface" />}
        <span className="hidden min-[1180px]:block max-w-[100px] text-sm text-textSecondary truncate">{name}</span>
        <ChevronIcon className="hidden sm:block w-4 h-4 text-textSecondary" />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 z-dropdown min-w-[140px] mt-2 p-2 rounded-lg bg-surface shadow-raised whitespace-nowrap">
          <Link to="/templates/my" className={itemClass} onClick={() => setIsOpen(false)}>
            내 템플릿
          </Link>
          <Link to="/friends" className={itemClass} onClick={() => setIsOpen(false)}>
            친구
            {pendingRequestCount > 0 && <CountBadge count={pendingRequestCount} />}
          </Link>
          <button type="button" className={itemClass} onClick={handleLogout}>
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
}

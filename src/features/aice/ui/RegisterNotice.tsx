import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { ActionBar } from "@/shared/ui/molecules/ActionBar";

/** 시험 접수 기간에만 보이는 알림 */
export function RegisterNotice({ daysLeft, onRegister }: { daysLeft: number; onRegister: () => void }) {
  return (
    <section aria-label="AICE 접수" className="flex flex-wrap items-center justify-between gap-3 mt-4 p-4 sm:px-5 rounded-lg bg-yellow-100 text-yellow-800">
      <div>
        <p className="text-base font-bold">AICE 접수 기간이에요{daysLeft === 0 ? ", 오늘까지예요" : `, ${daysLeft}일 남았어요`}</p>
        <p className="text-sm">3월 1일부터 19일까지예요. 바뀔 수 있으니 공식 사이트에서 확인하세요.</p>
      </div>
      <ActionBar className="w-full">
        <AppButton variant="outline" onClick={() => window.open("https://aice.study", "_blank", "noopener")}>
          접수하러 가기
        </AppButton>
        <AppButton onClick={onRegister}>
          접수했어요
        </AppButton>
      </ActionBar>
    </section>
  );
}

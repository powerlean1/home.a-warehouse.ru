import voiceScanIcon from '@assets/icons/icon-voice-scan.svg'
import { PLAN_LABELS, type SubscriptionPlan } from '@/entities/user'

interface HomeTopBarProps {
  plan: SubscriptionPlan
  onScan?: () => void
}

export function HomeTopBar({ plan, onScan }: HomeTopBarProps) {
  return (
    <div className="flex items-center justify-between animate-fade-in" data-node-id="227:58">
      <div
        className="flex h-[52px] w-[106px] shrink-0 items-center rounded-[30px] border border-border-soft bg-surface-muted pl-8 shadow-[0_0_2px_rgba(0,0,0,0.05)]"
        data-node-id="227:60"
      >
        <span
          className="text-card-title font-medium leading-normal text-text-legal"
          data-node-id="227:61"
        >
          {PLAN_LABELS[plan]}
        </span>
      </div>

      <button
        type="button"
        onClick={onScan}
        aria-label="Сканировать QR-код"
        className="flex size-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="227:64"
      >
        <img src={voiceScanIcon} alt="" className="size-4" aria-hidden data-node-id="227:65" />
      </button>
    </div>
  )
}

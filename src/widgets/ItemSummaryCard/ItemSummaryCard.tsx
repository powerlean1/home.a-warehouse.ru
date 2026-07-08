import { ItemPhotoThumb } from '@/shared/ui/ItemPhotoThumb'
import { cn } from '@/shared/lib/cn'

interface ItemSummaryCardProps {
  name: string
  article?: string
  photo?: string
  className?: string
}

export function ItemSummaryCard({ name, article, photo, className }: ItemSummaryCardProps) {
  return (
    <div
      className={cn(
        'relative flex h-[96px] items-center gap-4 rounded-[25px] border border-[#dadada] bg-white px-[22px] shadow-[0_0_2px_rgba(0,0,0,0.05)]',
        className,
      )}
      data-node-id="148:917"
    >
      <ItemPhotoThumb
        photo={photo}
        className="size-[52px] rounded-[13.684px]"
      />
      <div className="min-w-0 flex-1">
        <p
          className="truncate text-[20px] font-medium leading-[normal] text-accent-dark"
          data-node-id="148:972"
        >
          {name}
        </p>
        {article && (
          <p
            className="truncate text-card-title font-medium leading-[normal] text-[rgba(44,44,44,0.5)]"
            data-node-id="148:973"
          >
            {article}
          </p>
        )}
      </div>
    </div>
  )
}

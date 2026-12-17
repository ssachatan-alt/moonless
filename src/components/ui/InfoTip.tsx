import { useId, useState, type ReactNode } from 'react'
import { Info } from 'lucide-react'
import { cn } from '../../lib/utils'

interface InfoTipProps {
  children: ReactNode
  label?: string
  className?: string
  side?: 'top' | 'bottom'
}

export function InfoTip({
  children,
  label = 'More information',
  className,
  side = 'top',
}: InfoTipProps) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const tooltipId = `${id}-tip`

  return (
    <span className={cn('relative inline-flex align-middle', className)}>
      <button
        type="button"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-lunar/15 text-lunar/45 transition-colors hover:border-cyan/45 hover:text-cyan"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
        onClick={() => setOpen((value) => !value)}
      >
        <Info size={13} strokeWidth={1.7} />
      </button>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            'absolute left-1/2 z-40 w-[min(19rem,78vw)] -translate-x-1/2 border border-lunar/15 bg-midnight/95 px-3.5 py-3 text-[11.5px] font-normal leading-relaxed tracking-normal text-lunar/72 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-md',
            side === 'top' ? 'bottom-full mb-2.5' : 'top-full mt-2.5',
          )}
        >
          {children}
        </span>
      )}
    </span>
  )
}

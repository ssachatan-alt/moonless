import type { ReactNode } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { useFullscreen } from '../../hooks/useFullscreen'
import { cn } from '../../lib/utils'

interface SimFrameProps {
  label: string
  children: ReactNode
  actions?: ReactNode
  className?: string
  footnote?: string
}

export function SimFrame({
  label,
  children,
  actions,
  className,
  footnote,
}: SimFrameProps) {
  const { ref, expanded, toggle, isPseudo } = useFullscreen<HTMLDivElement>()

  return (
    <div
      ref={ref}
      className={cn(
        'sim-frame panel relative overflow-hidden',
        expanded && isPseudo && 'fixed inset-0 z-[80] m-0 overflow-y-auto border-0 bg-space p-3 sm:p-6',
        className,
      )}
    >
      <div className="sim-header flex flex-wrap items-center justify-between gap-3 border-b border-lunar/10 px-4 py-3 md:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-1.5 w-1.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan/60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan" />
          </span>
          <span className="mono truncate text-[10px] uppercase tracking-[0.2em] text-lunar/55">
            {label}
          </span>
          <span className="mono hidden text-[9px] uppercase tracking-[0.16em] text-lunar/25 sm:inline">
            / interactive model
          </span>
        </div>
        <div className="flex items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={() => void toggle()}
            className="icon-btn h-9 w-9"
            aria-label={expanded ? 'Exit fullscreen simulation' : 'Expand simulation to fullscreen'}
            title={expanded ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {expanded ? (
              <Minimize2 size={15} strokeWidth={1.6} />
            ) : (
              <Maximize2 size={15} strokeWidth={1.6} />
            )}
          </button>
        </div>
      </div>
      <div className="sim-body">{children}</div>
      {footnote && (
        <div className="border-t border-lunar/10 px-4 py-2.5 md:px-5">
          <p className="mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-lunar/30">
            {footnote}
          </p>
        </div>
      )}
    </div>
  )
}

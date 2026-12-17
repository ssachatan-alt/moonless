import type { ReactNode } from 'react'
import { Reveal } from './Reveal'
import { cn } from '../../lib/utils'

interface ChapterHeadingProps {
  number: string
  eyebrow: string
  title: ReactNode
  lede: ReactNode
  id: string
  className?: string
}

export function ChapterHeading({
  number,
  eyebrow,
  title,
  lede,
  id,
  className,
}: ChapterHeadingProps) {
  return (
    <header className={cn('mb-12 md:mb-16', className)}>
      <div className="flex items-center justify-between gap-5 border-t border-lunar/15 pt-4">
        <div className="flex items-center gap-3">
          <span className="mono text-[10px] uppercase tracking-[0.22em] text-cyan/85">
            Ch. {number}
          </span>
          <span className="h-px w-7 bg-lunar/25" aria-hidden="true" />
          <span className="kicker">{eyebrow}</span>
        </div>
        <span className="kicker hidden text-lunar/30 sm:block">Moonless / Field guide</span>
      </div>
      <div className="mt-7 grid gap-6 md:mt-10 lg:grid-cols-12 lg:items-end lg:gap-10">
        <Reveal className="lg:col-span-8">
          <h2
            id={id}
            className="display max-w-[16ch] text-[clamp(2.75rem,6vw,6.1rem)] text-silver"
          >
            {title}
          </h2>
        </Reveal>
        <Reveal delay={0.08} className="lg:col-span-4">
          <p className="max-w-md text-[0.98rem] leading-[1.7] text-lunar/58 md:text-[1.05rem] lg:justify-self-end">
            {lede}
          </p>
        </Reveal>
      </div>
    </header>
  )
}

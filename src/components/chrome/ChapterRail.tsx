import { useEffect, useState } from 'react'
import { CHAPTERS } from '../../lib/constants'
import { cn } from '../../lib/utils'

export function ChapterRail() {
  const [active, setActive] = useState('beginning')

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const threshold = window.innerHeight * 0.38
      let current = CHAPTERS[0].id
      for (const chapter of CHAPTERS) {
        const element = document.getElementById(chapter.id)
        if (element && element.getBoundingClientRect().top <= threshold) {
          current = chapter.id
        }
      }
      setActive(current)
    }
    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <nav
      aria-label="Chapter navigation"
      className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-end xl:flex min-[1740px]:right-8"
    >
      <span className="kicker mb-4 hidden text-[8px] tracking-[0.3em] text-lunar/25 min-[1740px]:block">
        Chapters
      </span>
      <ul className="flex flex-col items-end">
        {CHAPTERS.map((chapter) => {
          const isActive = active === chapter.id
          const label = `${chapter.number} · ${chapter.nav}`
          return (
            <li key={chapter.id} className="group/rail relative">
              <a
                href={`#${chapter.id}`}
                title={label}
                aria-label={`${chapter.number === '∞' ? 'Finale' : `Chapter ${chapter.number}`}: ${chapter.title}`}
                aria-current={isActive ? 'location' : undefined}
                className="group flex min-h-[30px] items-center justify-end gap-3 py-1"
              >
                {/* Inline label — only when the viewport leaves a wide enough gutter. */}
                <span
                  className={cn(
                    'mono hidden text-[9px] uppercase tracking-[0.16em] transition-all duration-500 min-[1740px]:inline',
                    isActive
                      ? 'translate-x-0 text-cyan opacity-100'
                      : 'translate-x-1 text-lunar/55 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100',
                  )}
                >
                  <span className={cn('mr-1.5', isActive ? 'text-cyan/55' : 'text-lunar/35')}>
                    {chapter.number}
                  </span>
                  {chapter.nav}
                </span>
                <span
                  className={cn(
                    'block h-px transition-all duration-500 ease-cinematic',
                    isActive
                      ? 'w-6 bg-cyan shadow-[0_0_10px_rgba(103,232,249,0.9)]'
                      : 'w-2.5 bg-lunar/30 group-hover:w-4 group-hover:bg-lunar/70',
                  )}
                />
              </a>

              {/* Compact pill for narrower desktops — floats over content only on hover / focus. */}
              <span
                aria-hidden="true"
                className={cn(
                  'mono pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-full border border-lunar/12 bg-space/95 px-3 py-1.5 text-[9px] uppercase tracking-[0.16em] opacity-0 shadow-[0_8px_28px_rgba(0,0,0,0.55)] backdrop-blur-sm transition-all duration-300 group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-within/rail:translate-x-0 group-focus-within/rail:opacity-100 min-[1740px]:hidden',
                  isActive ? 'text-cyan' : 'text-lunar/75',
                )}
              >
                <span className={cn('mr-1.5', isActive ? 'text-cyan/55' : 'text-lunar/40')}>
                  {chapter.number}
                </span>
                {chapter.nav}
              </span>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

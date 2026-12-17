import { useCallback, useEffect, useState } from 'react'
import { Menu, Volume2, VolumeX } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { cn } from '../../lib/utils'
import { Logo } from '../ui/Logo'
import { MenuOverlay } from './MenuOverlay'

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { soundEnabled, toggleSound } = useApp()
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500',
          scrolled
            ? 'border-b border-lunar/10 bg-space/78 backdrop-blur-xl'
            : 'border-b border-transparent bg-transparent',
        )}
      >
        <div className="container-x flex h-16 items-center justify-between md:h-[76px]">
          <a
            href="#beginning"
            className="group flex items-center gap-3"
            aria-label="MOONLESS — back to the beginning"
          >
            <Logo className="transition-transform duration-700 ease-cinematic group-hover:rotate-[-12deg]" />
            <span className="font-display text-[1.42rem] font-normal leading-none tracking-[-0.035em] text-lunar">
              MOONLESS
            </span>
          </a>

          <p className="kicker absolute left-1/2 hidden -translate-x-1/2 text-lunar/35 lg:block">
            What if Earth had no Moon?
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className={cn('icon-btn w-auto gap-2 px-3.5', soundEnabled && 'border-cyan/45 text-cyan')}
              onClick={() => void toggleSound()}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute ambient space audio' : 'Play ambient space audio'}
              title={soundEnabled ? 'Mute ambient audio' : 'Play ambient audio'}
            >
              {soundEnabled ? (
                <Volume2 size={17} strokeWidth={1.6} />
              ) : (
                <VolumeX size={17} strokeWidth={1.6} />
              )}
              <span className="hidden items-end gap-[2px] sm:flex" aria-hidden="true">
                {[0.45, 0.9, 0.6, 0.8].map((height, index) => (
                  <span
                    key={index}
                    className={cn(
                      'w-[2px] rounded-full bg-current transition-all duration-500',
                      soundEnabled ? 'opacity-100' : 'h-[3px] opacity-30',
                    )}
                    style={
                      soundEnabled
                        ? {
                            height: `${8 + height * 8}px`,
                            animation: 'soft-pulse 1.8s ease-in-out infinite',
                            animationDelay: `${index * 0.22}s`,
                          }
                        : undefined
                    }
                  />
                ))}
              </span>
            </button>
            <button
              type="button"
              className="icon-btn w-auto gap-2 rounded-full px-4"
              onClick={() => setMenuOpen(true)}
              aria-label="Open chapter index"
              aria-haspopup="dialog"
            >
              <span className="mono hidden text-[10px] uppercase tracking-[0.18em] sm:inline">
                Index
              </span>
              <Menu size={17} strokeWidth={1.6} />
            </button>
          </div>
        </div>
      </header>
      <MenuOverlay open={menuOpen} onClose={closeMenu} />
    </>
  )
}

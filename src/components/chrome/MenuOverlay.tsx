import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, X } from 'lucide-react'
import { CHAPTERS } from '../../lib/constants'
import { Logo } from '../ui/Logo'
import earthDayUrl from '../../assets/planets/earth_day.jpg'
import moonUrl from '../../assets/planets/moon.jpg'

interface MenuOverlayProps {
  open: boolean
  onClose: () => void
}

export function MenuOverlay({ open, onClose }: MenuOverlayProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const restoreFocusRef = useRef<Element | null>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!open) return
    restoreFocusRef.current = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (!dialog) return
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null || element === document.activeElement)
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      const previous = restoreFocusRef.current
      if (previous instanceof HTMLElement && document.contains(previous)) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [open, onClose])

  return createPortal(
    open ? (
      <motion.div
        key="index"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Chapter index"
        className="fixed inset-0 z-[90] overflow-y-auto bg-space"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
          {/* atmosphere */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_82%_35%,rgba(57,123,255,0.17),transparent_62%),radial-gradient(ellipse_50%_45%_at_8%_92%,rgba(139,92,246,0.1),transparent_65%)]" />
            <div className="absolute inset-0 opacity-[0.18] [background-image:radial-gradient(1px_1px_at_20px_30px,#D9E2F2,transparent),radial-gradient(1px_1px_at_130px_90px,#D9E2F2,transparent),radial-gradient(1.5px_1.5px_at_260px_40px,#67E8F9,transparent),radial-gradient(1px_1px_at_340px_170px,#D9E2F2,transparent)] [background-size:380px_220px]" />
          </div>

          <div className="relative z-10 flex min-h-[100svh] flex-col">
            <div className="container-x flex h-16 shrink-0 items-center justify-between md:h-[76px]">
              <a
                href="#beginning"
                onClick={onClose}
                className="flex items-center gap-3"
                aria-label="MOONLESS — back to start"
              >
                <Logo />
                <span className="font-display text-[1.4rem] leading-none tracking-[-0.03em] text-lunar">
                  MOONLESS
                </span>
              </a>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="icon-btn"
                aria-label="Close chapter index"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="container-x grid flex-1 gap-10 py-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16 lg:py-10">
              <nav aria-label="Chapters" className="min-w-0">
                <p className="kicker mb-5 flex items-center gap-3">
                  <span className="h-px w-8 bg-cyan/60" />
                  The field guide
                </p>
                <ul className="border-y border-lunar/10">
                  {CHAPTERS.map((chapter, index) => (
                    <motion.li
                      key={chapter.id}
                      className="border-b border-lunar/10 last:border-b-0"
                      initial={reduce ? false : { opacity: 0, x: -18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.55,
                        delay: reduce ? 0 : 0.06 + index * 0.035,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    >
                      <a
                        href={`#${chapter.id}`}
                        onClick={onClose}
                        className="group flex items-center gap-4 py-3 md:gap-6 md:py-[0.82rem]"
                      >
                        <span className="mono w-6 shrink-0 text-[10px] tracking-[0.1em] text-lunar/32 transition-colors group-hover:text-cyan">
                          {chapter.number}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-[clamp(1.5rem,2.85vw,2.55rem)] font-light leading-[1.05] tracking-[-0.03em] text-lunar/80 transition-all duration-500 group-hover:translate-x-1.5 group-hover:text-white">
                            {chapter.title}
                          </span>
                          <span className="mt-0.5 hidden text-[12px] text-lunar/38 transition-colors group-hover:text-lunar/60 sm:block">
                            {chapter.short}
                          </span>
                        </span>
                        <ArrowUpRight
                          size={20}
                          strokeWidth={1.3}
                          className="shrink-0 -translate-x-2 text-cyan opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </a>
                    </motion.li>
                  ))}
                </ul>
                <p className="kicker mt-5 text-lunar/35">
                  8 chapters · about 12 minutes · no sign-up
                </p>
              </nav>

              <motion.div
                className="relative hidden min-h-[440px] lg:block"
                initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                aria-hidden="true"
              >
                <div className="absolute left-1/2 top-1/2 h-[430px] w-[430px] -translate-x-1/2 -translate-y-1/2">
                  <div className="absolute inset-0 rounded-full border border-lunar/10" />
                  <div className="absolute inset-[44px] rounded-full border border-dashed border-lunar/10" />
                  <div className="absolute inset-[86px] rounded-full border border-cyan/10" />
                  <div className="absolute inset-[140px] overflow-hidden rounded-full bg-[#0a1c46] shadow-[0_0_90px_rgba(57,123,255,0.35),inset_-30px_-20px_80px_rgba(0,0,0,0.8)]">
                    <div
                      className="absolute inset-0 bg-cover bg-center opacity-90"
                      style={{ backgroundImage: `url(${earthDayUrl})` }}
                    />
                    <div className="absolute inset-0 rounded-full shadow-[inset_-34px_-28px_70px_rgba(0,0,0,0.85),inset_14px_10px_28px_rgba(103,232,249,0.12)]" />
                  </div>
                  <div className="absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2">
                    <div className="animate-spin-slow absolute inset-0">
                      <div className="absolute left-1/2 top-0 h-7 w-7 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-[#c7d1df] shadow-[0_0_24px_rgba(217,226,242,0.45)]">
                        <div
                          className="absolute inset-0 bg-cover opacity-90"
                          style={{ backgroundImage: `url(${moonUrl})` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <p className="absolute bottom-0 left-0 max-w-xs text-[13px] leading-relaxed text-lunar/45">
                  One moon. One planet. A completely different world.
                  <span className="mono mt-2 block text-[9px] uppercase tracking-[0.2em] text-lunar/28">
                    Orbit & scale compressed
                  </span>
                </p>
              </motion.div>
            </div>

            <div className="container-x flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-lunar/10 py-5">
              <p className="kicker text-lunar/35">Built for Hack Club Explorables · 2026</p>
              <a href="#references" onClick={onClose} className="kicker transition-colors hover:text-lunar">
                References &amp; method
              </a>
            </div>
          </div>
      </motion.div>
    ) : null,
    document.body,
  )
}

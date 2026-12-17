import { ArrowDown, Moon, RotateCcw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { cn } from '../../lib/utils'
import { Button } from '../ui/Button'
import { LazyCelestial } from '../three/LazyCelestial'

const STATS = [
  { value: '384,400 km', label: 'Average Earth–Moon distance' },
  { value: '≈ 2.2×', label: 'Moon’s tide-generating force vs the Sun' },
  { value: '23.4°', label: 'Earth’s axis, steadied over deep time' },
  { value: '27.3 days', label: 'One orbit — and one face ever turned to us' },
]

export function Hero() {
  const { moonPresent, removeMoon, restoreMoon, reduceMotion, notify } = useApp()

  const toggleMoon = () => {
    if (moonPresent) {
      removeMoon()
      notify('Moon removed. Earth keeps spinning — for now. Scroll on to see what actually changes.')
    } else {
      restoreMoon()
      notify('The Moon is back in orbit, 384,400 km away, as if it never left.')
    }
  }

  return (
    <section
      id="beginning"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <div className="absolute inset-0 -z-10">
        <LazyCelestial variant="hero" moonPresent={moonPresent} reduceMotion={reduceMotion} />
      </div>

      {/* Legibility gradients: soft top/bottom wash on phones, long left wash on desktop. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(5,7,15,0.86)_0%,rgba(5,7,15,0.42)_38%,rgba(5,7,15,0.5)_66%,rgba(5,7,15,0.92)_100%)] md:bg-[linear-gradient(90deg,rgba(5,7,15,0.95)_0%,rgba(5,7,15,0.8)_32%,rgba(5,7,15,0.2)_60%,rgba(5,7,15,0)_100%)]"
      />

      <div className="container-x relative flex flex-1 flex-col justify-center pb-16 pt-28 md:pb-20 md:pt-32">
        <div className="max-w-[48rem]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
            <span className="mono inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/[0.06] px-3 py-1.5 text-[9.5px] uppercase tracking-[0.2em] text-cyan">
              <span className="h-1 w-1 rounded-full bg-cyan" />
              Interactive field guide
            </span>
            <span className="kicker">8 chapters · about 12 minutes</span>
          </div>

          <h1
            id="hero-title"
            className="display mt-7 text-[clamp(3.45rem,8.4vw,8.6rem)] text-silver"
          >
            What if Earth had <em className="font-light italic">no Moon?</em>
          </h1>

          <p className="mt-7 max-w-[34rem] text-[1.02rem] leading-[1.75] text-lunar/68 md:text-[1.1rem]">
            One moon. One planet. A completely different world. Remove it and watch
            gravity, darkness, seasons, time, and life rearrange themselves —
            slowly, strangely, and never quite the way the movies predict.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onClick={toggleMoon}
              aria-pressed={!moonPresent}
              className="group"
            >
              {moonPresent ? (
                <>
                  <Moon
                    size={17}
                    strokeWidth={1.7}
                    className="transition-transform duration-500 ease-cinematic group-hover:-rotate-12"
                  />
                  Remove the Moon
                </>
              ) : (
                <>
                  <RotateCcw
                    size={16}
                    strokeWidth={1.8}
                    className="transition-transform duration-500 ease-cinematic group-hover:-rotate-45"
                  />
                  Bring Back the Moon
                </>
              )}
            </Button>
            <a
              href="#oceans"
              className="btn btn-outline min-h-[54px] px-7 text-[0.95rem]"
            >
              Start the experiment
              <ArrowDown size={16} strokeWidth={1.6} aria-hidden="true" />
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2" aria-live="polite">
            <span
              className={cn(
                'relative inline-flex h-2 w-2 rounded-full',
                moonPresent
                  ? 'bg-cyan shadow-[0_0_12px_rgba(103,232,249,0.95)]'
                  : 'bg-rose-400/85',
              )}
              aria-hidden="true"
            />
            <span className="mono text-[9.5px] uppercase tracking-[0.22em] text-lunar/45">
              Lunar status
            </span>
            <span className="text-[12.5px] text-lunar/80">
              {moonPresent
                ? 'In orbit · 384,400 km away'
                : 'Removed · Earth is on its own'}
            </span>
          </div>
        </div>
      </div>

      <a
        href="#oceans"
        className="absolute bottom-36 right-10 z-10 hidden flex-col items-center gap-3 text-lunar/40 transition-colors hover:text-cyan xl:flex"
        aria-label="Scroll to chapter 2, The Oceans"
      >
        <span className="kicker writing-vertical text-[8.5px] tracking-[0.3em]">
          Scroll to explore
        </span>
        <span className="relative h-14 w-px overflow-hidden bg-lunar/15">
          <span className="animate-scroll-cue absolute inset-0 bg-cyan" />
        </span>
      </a>

      <div className="container-x relative z-10 pb-7 md:pb-9">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-lunar/12 pt-5 md:grid-cols-4 md:gap-x-10">
          {STATS.map((stat) => (
            <div key={stat.label} className="min-w-0">
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="block font-display text-[1.45rem] font-light leading-none tracking-[-0.02em] text-lunar/92 md:text-[1.75rem]">
                  {stat.value}
                </span>
                <span className="mt-1.5 block text-[11px] leading-snug text-lunar/42">
                  {stat.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

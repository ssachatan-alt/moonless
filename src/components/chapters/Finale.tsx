import { useMemo, useState } from 'react'
import { ArrowUp, Check, ExternalLink, Moon, RotateCcw, Share2, Sparkles, Star } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { SITE_URL, SHARE_TEXT } from '../../lib/constants'
import { IMAGE_CREDITS, SCOPE_NOTES, SOURCES } from '../../lib/references'
import { cn, copyToClipboard, scrollToTop } from '../../lib/utils'
import { Button } from '../ui/Button'
import { LazyCelestial } from '../three/LazyCelestial'
import { Logo } from '../ui/Logo'

export function Finale() {
  const { moonPresent, restoreMoon, reduceMotion, notify, playTone, triggerMeteorShower } = useApp()
  const [filter, setFilter] = useState('All')

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(SOURCES.map((source) => source.category)))],
    [],
  )
  const visibleSources = useMemo(
    () => (filter === 'All' ? SOURCES : SOURCES.filter((source) => source.category === filter)),
    [filter],
  )

  const handleBringBack = () => {
    if (!moonPresent) {
      restoreMoon()
      notify('The Moon is back — 384,400 km away, steadying the tilt and pulling the tides.')
    } else {
      notify('The Moon is already home in orbit. Some things are worth keeping.')
    }
  }

  const handleReplay = () => {
    scrollToTop()
  }

  const handleShare = async () => {
    const data = {
      title: 'MOONLESS — What If Earth Had No Moon?',
      text: SHARE_TEXT,
      url: SITE_URL,
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(data)
        playTone(440, 0.5, 0.02)
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    const copied = await copyToClipboard(`${SHARE_TEXT} ${SITE_URL}`)
    notify(
      copied
        ? 'Share text and link copied to your clipboard. Send it to a curious human.'
        : 'Sharing is not available in this browser — copy the address from the address bar.',
    )
    if (copied) playTone(440, 0.5, 0.02)
  }

  return (
    <div>
      {/* ---------------- Cinematic finale ---------------- */}
      <section
        id="finale"
        aria-labelledby="finale-title"
        className="relative isolate overflow-hidden"
      >
        <div className="absolute inset-0 -z-10">
          <LazyCelestial variant="finale" moonPresent={moonPresent} reduceMotion={reduceMotion} />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(5,7,15,0.9)_0%,rgba(5,7,15,0.66)_44%,rgba(5,7,15,0.3)_66%,rgba(5,7,15,0.72)_100%)] md:bg-[linear-gradient(90deg,rgba(5,7,15,0.95)_0%,rgba(5,7,15,0.82)_34%,rgba(5,7,15,0.24)_64%,rgba(5,7,15,0.04)_100%)]"
        />

        <div className="container-x flex min-h-[100svh] flex-col justify-center pb-[38vh] pt-28 md:pb-24 md:pt-32 lg:pb-28">
          <div className="max-w-[37rem]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
              <span className="mono inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/[0.06] px-3 py-1.5 text-[9.5px] uppercase tracking-[0.2em] text-cyan">
                <span className="h-1 w-1 rounded-full bg-cyan" />
                Chapter ∞ · Return
              </span>
              <span className="kicker text-lunar/40">End of the field guide</span>
            </div>

            <h2
              id="finale-title"
              className="display mt-7 text-[clamp(3rem,6.6vw,6.4rem)] text-silver"
            >
              {moonPresent ? (
                <>
                  Our Moon. <em className="font-light italic">Our Earth.</em>
                </>
              ) : (
                <>
                  A world without its <em className="font-light italic">Moon.</em>
                </>
              )}
            </h2>

            <p className="mt-6 max-w-[33rem] text-[1rem] leading-[1.78] text-lunar/68 md:text-[1.06rem]">
              {moonPresent
                ? 'You removed it, watched the oceans, the tilt and the night answer, and brought it home again. Earth’s Moon is not a prop holding the planet up — it is a quiet shaper of tides, seasons, time and the dark.'
                : 'You have seen what would change overnight — darker nights, no lunar spring tides — and what would unfold only across millions of years. Nothing here is held together by magic. Gravity does the quiet work.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={handleBringBack} className="group">
                {moonPresent ? (
                  <Check size={17} strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <Moon
                    size={17}
                    strokeWidth={1.7}
                    className="transition-transform duration-500 ease-cinematic group-hover:-rotate-12"
                    aria-hidden="true"
                  />
                )}
                Bring Back the Moon
              </Button>
              <Button size="lg" variant="outline" onClick={handleReplay}>
                <RotateCcw size={16} strokeWidth={1.7} aria-hidden="true" />
                Replay from the beginning
              </Button>
              <Button size="lg" variant="outline" onClick={() => void handleShare()}>
                <Share2 size={16} strokeWidth={1.7} aria-hidden="true" />
                Share
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2" aria-live="polite">
              <span
                className={cn(
                  'relative inline-flex h-2 w-2 rounded-full',
                  moonPresent ? 'bg-cyan shadow-[0_0_12px_rgba(103,232,249,0.95)]' : 'bg-violet-300/85',
                )}
                aria-hidden="true"
              />
              <span className="mono text-[9.5px] uppercase tracking-[0.22em] text-lunar/45">
                Lunar status
              </span>
              <span className="text-[12.5px] text-lunar/80">
                {moonPresent ? 'In orbit · 384,400 km away · tides, tilt and night restored' : 'Removed · Earth is on its own'}
              </span>
            </div>

            <p className="mono mt-7 text-[9.5px] uppercase tracking-[0.18em] text-lunar/32">
              8 chapters · 6 interactive models · 0 sign-ups
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- Method & references ---------------- */}
      <section
        id="references"
        aria-labelledby="references-title"
        className="border-t border-lunar/10"
      >
        <div className="container-x py-24 md:py-32">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-3">
                <span className="mono text-[10px] uppercase tracking-[0.22em] text-cyan/85">
                  Method &amp; sources
                </span>
                <span className="h-px w-7 bg-lunar/25" aria-hidden="true" />
                <span className="kicker">How we know</span>
              </div>
              <h2
                id="references-title"
                className="display mt-5 max-w-[18ch] text-[clamp(2.4rem,5vw,4.8rem)] text-silver"
              >
                How we know — and what we <em className="font-light italic">don’t</em>
              </h2>
            </div>
            <p className="max-w-md text-[0.96rem] leading-[1.75] text-lunar/58 lg:col-span-4 lg:justify-self-end">
              This guide mixes well-measured physics with informed speculation. Here is how to tell
              them apart, followed by the sources behind the numbers and a filterable list of
              further reading.
            </p>
          </div>

          {/* Scope notes */}
          <div className="mt-12 grid gap-x-8 gap-y-8 border-t border-lunar/12 pt-10 md:grid-cols-2 lg:grid-cols-4">
            {SCOPE_NOTES.map((note, index) => (
              <div key={note.title}>
                <div className="flex items-center gap-3">
                  <span className="mono text-[9.5px] uppercase tracking-[0.18em] text-lunar/32">
                    0{index + 1}
                  </span>
                  <span className="h-px flex-1 bg-lunar/10" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-[1.55rem] font-light leading-tight tracking-[-0.02em] text-lunar/92">
                  {note.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.72] text-lunar/55">{note.text}</p>
              </div>
            ))}
          </div>

          {/* Sources */}
          <div className="mt-16 border-t border-lunar/12 pt-10 md:mt-20">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <div>
                <span className="note-label">References · {SOURCES.length} sources</span>
                <h3 className="mt-2 font-display text-[clamp(1.7rem,3vw,2.3rem)] font-light leading-tight tracking-[-0.025em] text-lunar">
                  Where the numbers come from
                </h3>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter references by topic">
                {categories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    className="chip"
                    aria-pressed={filter === category}
                    onClick={() => setFilter(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <ol className="mt-8 grid gap-x-12 border-t border-lunar/10 md:grid-cols-2">
              {visibleSources.map((source) => {
                const number = SOURCES.findIndex((item) => item.id === source.id) + 1
                return (
                  <li
                    key={source.id}
                    className="flex gap-4 border-b border-lunar/10 py-5 first:md:border-t-0"
                  >
                    <span className="mono w-6 shrink-0 pt-1 text-[10px] tracking-[0.08em] text-lunar/30">
                      {String(number).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="link-underline font-display text-[1.16rem] font-normal leading-snug tracking-[-0.015em] text-lunar/88"
                        >
                          {source.title}
                          <ExternalLink size={11} strokeWidth={1.7} className="shrink-0 opacity-60" aria-hidden="true" />
                        </a>
                        <span className="mono rounded-full border border-lunar/12 px-2 py-0.5 text-[8.5px] uppercase tracking-[0.12em] text-lunar/38">
                          {source.category}
                        </span>
                      </div>
                      <p className="mono mt-1.5 text-[9.5px] uppercase tracking-[0.1em] text-lunar/38">
                        {source.publisher} · {source.year}
                      </p>
                      <p className="mt-2 text-[12.5px] leading-[1.65] text-lunar/55">{source.supports}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
            <p className="mt-6 text-[11.5px] leading-relaxed text-lunar/38">
              All external links open in a new tab. References were checked for accuracy, but
              science keeps moving — if a link has gone stale, search the title and publisher.
            </p>
          </div>

          {/* Image credits + colophon */}
          <div className="mt-14 grid gap-6 border-t border-lunar/12 pt-8 md:grid-cols-2 md:gap-12">
            <div>
              <span className="note-label">Imagery &amp; credits</span>
              <p className="mt-3 text-[12.5px] leading-[1.7] text-lunar/50">{IMAGE_CREDITS}</p>
            </div>
            <div>
              <span className="note-label">Colophon</span>
              <p className="mt-3 text-[12.5px] leading-[1.7] text-lunar/50">
                Built for the Hack Club Explorables Challenge as a static, open web page: React,
                TypeScript, Three.js, Canvas 2D, Motion and Tailwind CSS. No accounts, no tracking,
                no paid APIs. Ambient audio is synthesized in your browser and is muted by default.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Footer ---------------- */}
      <footer className="border-t border-lunar/10">
        <div className="container-x flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between md:py-9">
          <div className="flex items-center gap-3">
            <Logo />
            <div>
              <p className="font-display text-[1.3rem] leading-none tracking-[-0.03em] text-lunar/88">
                MOONLESS
              </p>
              <p className="mt-1.5 text-[11.5px] text-lunar/38">
                What if Earth had no Moon? An interactive field guide.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
            <button
              type="button"
              onClick={triggerMeteorShower}
              className="group inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-2 text-[11.5px] text-lunar/45 transition-colors hover:text-cyan"
              title="A small reward for reading to the end."
            >
              <Star
                size={13}
                strokeWidth={1.7}
                className="transition-transform duration-700 ease-cinematic group-hover:rotate-[72deg]"
                aria-hidden="true"
              />
              Make a wish
            </button>
            <span className="hidden h-4 w-px bg-lunar/12 sm:block" aria-hidden="true" />
            <a
              href="#references"
              className="inline-flex min-h-[40px] items-center rounded-full px-3.5 py-2 text-[11.5px] text-lunar/45 transition-colors hover:text-lunar"
            >
              References
            </a>
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-2 text-[11.5px] text-lunar/45 transition-colors hover:text-lunar"
            >
              <ArrowUp size={13} strokeWidth={1.7} aria-hidden="true" />
              Back to top
            </button>
          </div>
        </div>
        <div className="container-x flex flex-wrap items-center justify-between gap-2 border-t border-lunar/8 py-4">
          <p className="mono text-[8.5px] uppercase tracking-[0.16em] text-lunar/25">
            Hack Club Explorables · 2026 · Made for curious humans
          </p>
          <p className="mono inline-flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.16em] text-lunar/25">
            <Sparkles size={10} strokeWidth={1.7} aria-hidden="true" />
            Try typing “moon” anywhere
          </p>
        </div>
      </footer>
    </div>
  )
}

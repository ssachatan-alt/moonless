import { Droplets, Gauge, RefreshCw } from 'lucide-react'
import { ChapterHeading } from '../ui/ChapterHeading'
import { InfoTip } from '../ui/InfoTip'
import { Reveal } from '../ui/Reveal'
import { TidesLab } from '../sims/TidesLab'

const TAKEAWAYS = [
  {
    icon: RefreshCw,
    title: 'Half the rhythm disappears',
    text: 'The Sun still raises tides. In our idealised model they carry about 31% of today’s peak tidal forcing. What vanishes is the lunar calendar: the strong spring tides at New and Full Moon, and the weak neap tides a week later.',
  },
  {
    icon: Gauge,
    title: 'Coasts would feel it unevenly',
    text: 'Real tidal range depends on the shape and depth of each ocean basin. A weaker tide-generating force would not shrink every coastline’s tide by the same fraction — some shores would still see clear solar tides, while others would notice far less.',
  },
  {
    icon: Droplets,
    title: 'No sloshing catastrophe',
    text: 'The Moon is not holding the ocean up. If it vanished tonight, no wall of water would sweep around the planet. The sea would simply stop feeling the Moon’s twice-daily tug and settle into a gentler, Sun-driven rhythm.',
  },
]

export function OceansChapter() {
  return (
    <div className="container-x py-24 md:py-32">
      <ChapterHeading
        id="oceans-title"
        number="02"
        eyebrow="The Oceans"
        title={
          <>
            Tides without the <em className="font-light italic">Moon</em>
          </>
        }
        lede="The Moon is not the only thing pulling on our seas — just the strongest. Switch it off and the ocean does not go still. It changes rhythm."
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="space-y-4 lg:col-span-7">
          <div className="prose-science max-w-2xl">
            <p>
              Most coastlines see two high tides and two low tides a day. The Moon raises two
              bulges of water: one on the side facing it, and one on the far side of Earth, where
              its pull is weakest. As Earth spins through those bulges, the water seems to rise
              and fall along the shore.
            </p>
            <p>
              The Sun raises tides too. It is staggeringly massive but also staggeringly far
              away, so its tide-generating force works out to{' '}
              <strong>a little less than half of the Moon’s</strong>. When the Sun and Moon line
              up at New and Full Moon, their tides add into spring tides. When they pull at
              right angles, the bulges partly cancel into gentler neap tides.
            </p>
            <p>
              Crucially, tides are not water rushing across the planet. They are slow waves shaped
              by coastlines, ocean floors and the size of each basin. That is why the Bay of
              Fundy sees some of the planet’s biggest tides while the Mediterranean barely seems
              to notice.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-5">
          <div className="panel-flat h-full p-5 md:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="note-label">The tug-of-war, in numbers</span>
              <InfoTip label="How the tidal ratio is estimated">
                Tidal force scales as mass ÷ distance³. Using the Moon’s mass and the Sun’s mass
                with their distances gives about 2.17 — so the Moon’s tide-generating force is
                roughly 2.2 times the Sun’s. NASA describes the Sun’s as “a little less than
                half” of the Moon’s.
              </InfoTip>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] text-lunar/80">Moon’s tide-generating force</span>
                  <span className="mono text-[11px] text-cyan">≈ 2.17 × Sun</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-lunar/10">
                  <div
                    className="h-full w-[68.5%] rounded-full bg-gradient-to-r from-earth to-cyan"
                    aria-hidden="true"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] text-lunar/80">Sun’s tide-generating force</span>
                  <span className="mono text-[11px] text-lunar/50">≈ 46% of the Moon’s</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-lunar/10">
                  <div
                    className="h-full w-[31.5%] rounded-full bg-amber-300/70"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <dl className="mt-7 space-y-3.5 border-t border-lunar/10 pt-5 text-[12.5px] leading-relaxed">
              <div className="flex gap-3">
                <dt className="mono w-[4.6rem] shrink-0 pt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-lunar/40">
                  Spring
                </dt>
                <dd className="text-lunar/65">
                  New &amp; Full Moon — Sun and Moon pull in line, tides grow.
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="mono w-[4.6rem] shrink-0 pt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-lunar/40">
                  Neap
                </dt>
                <dd className="text-lunar/65">
                  Quarter moons — pulls at right angles, tides shrink.
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="mono w-[4.6rem] shrink-0 pt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-lunar/40">
                  Month
                </dt>
                <dd className="text-lunar/65">
                  One full spring–neap–spring cycle takes about 29.5 days.
                </dd>
              </div>
            </dl>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12 md:mt-16" y={28}>
        <TidesLab />
      </Reveal>

      <div className="mt-14 grid gap-8 border-t border-lunar/12 pt-10 md:grid-cols-3 md:gap-10">
        {TAKEAWAYS.map((item, index) => (
          <Reveal key={item.title} delay={index * 0.06}>
            <div className="flex items-center gap-3">
              <item.icon size={16} strokeWidth={1.6} className="text-cyan/80" aria-hidden="true" />
              <span className="mono text-[9.5px] uppercase tracking-[0.2em] text-lunar/35">
                0{index + 1}
              </span>
            </div>
            <h3 className="mt-3 font-display text-[1.5rem] font-light leading-tight tracking-[-0.02em] text-lunar/92">
              {item.title}
            </h3>
            <p className="mt-2.5 text-[13.5px] leading-[1.7] text-lunar/58">{item.text}</p>
          </Reveal>
        ))}
      </div>

      <p className="mt-10 max-w-3xl border-l-2 border-aurora/50 pl-4 text-[12.5px] leading-relaxed text-lunar/45">
        <span className="mono mr-2 text-[9.5px] uppercase tracking-[0.18em] text-aurora/80">
          Beyond the obvious
        </span>
        Lunar tides help stir and mix the deep ocean. Over millions of years, losing that mixing
        could nudge ocean circulation and climate — a subtler and much less certain consequence
        than the rise and fall of the tides themselves.
      </p>
    </div>
  )
}

import { Clock, Hourglass, MoveUpRight } from 'lucide-react'
import { ChapterHeading } from '../ui/ChapterHeading'
import { Reveal } from '../ui/Reveal'
import { DayLengthLab } from '../sims/DayLengthLab'

const TAKEAWAYS = [
  {
    icon: MoveUpRight,
    title: 'The Moon is leaving, and taking spin with it',
    text: 'Every year the Moon drifts about 3.8 centimetres farther from Earth. The energy comes from Earth’s rotation: lunar tides act as an incredibly gentle brake, stretching each day by roughly 1.7 milliseconds per century.',
  },
  {
    icon: Hourglass,
    title: 'We can read the old spin in stone',
    text: 'About 620 million years ago, tides left layered sediments — tidal rhythmites — that record days of roughly 21.9 hours. The day really has been getting longer, and the Moon really has been moving out.',
  },
  {
    icon: Clock,
    title: 'Removing the Moon freezes nothing',
    text: 'If the Moon vanished today, Earth would keep spinning at 24 hours. Solar tides would still brake us, far more weakly. The deep future would be a slower drift into longer days — not a stopped clock, and not an overnight change.',
  },
]

export function TimeChapter() {
  return (
    <div className="container-x py-24 md:py-32">
      <ChapterHeading
        id="time-title"
        number="05"
        eyebrow="Deep Time"
        title={
          <>
            The length of a <em className="font-light italic">day</em>
          </>
        }
        lede="Earth’s 24-hour day is not a fixed constant. It is a slow negotiation with the Moon — one measured in milliseconds per century and read from rocks hundreds of millions of years old."
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-7">
          <div className="prose-science max-w-2xl">
            <p>
              The Moon raises tides in the oceans, and friction drags those tidal bulges slightly
              ahead of the line joining Earth and Moon. The Moon’s gravity pulls back on that
              bulge, creating a tiny torque that saps Earth’s spin. Conservation of angular
              momentum sends the stolen spin into the Moon’s orbit, pushing it about{' '}
              <strong>3.8 centimetres farther away each year</strong>.
            </p>
            <p>
              The change is almost unimaginably slow: about <strong>1.7 milliseconds per
              century</strong>. But multiplied across hundreds of millions of years, it adds up.
              Around 620 million years ago, layered tidal sediments suggest Earth turned fast
              enough for a day to last about <strong>21.9 hours</strong> — and the year held more
              days than it does now.
            </p>
            <p>
              So what happens if the Moon disappears? Not a sudden stop. Earth keeps spinning at
              24 hours tomorrow, next year, and for longer than anyone can usefully picture. Only
              over vast stretches of time does the missing brake show up — and the honest answer
              for a Moonless Earth is that the details get fuzzy.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-5">
          <div className="panel-flat h-full p-5 md:p-6">
            <span className="note-label">Today, every day</span>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="mono text-[clamp(2.2rem,4vw,3rem)] leading-none text-lunar">
                1.7
              </span>
              <span className="text-[13px] leading-snug text-lunar/55">
                milliseconds added to the day
                <br />
                per century
              </span>
            </div>
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-lunar/10">
              <div
                className="h-full w-[12%] rounded-full bg-gradient-to-r from-earth to-cyan"
                aria-hidden="true"
              />
            </div>

            <dl className="mt-6 space-y-4 border-t border-lunar/10 pt-5">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[12.5px] text-lunar/50">Moon’s recession</dt>
                <dd className="mono text-[11.5px] text-cyan/90">≈ 3.8 cm / yr</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[12.5px] text-lunar/50">Day at ~620 Ma</dt>
                <dd className="mono text-[11.5px] text-lunar/80">≈ 21.9 hours</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[12.5px] text-lunar/50">One spin of Earth</dt>
                <dd className="mono text-[11.5px] text-lunar/80">23 h 56 m 4 s</dd>
              </div>
            </dl>

            <p className="mt-5 text-[11.5px] leading-relaxed text-lunar/42">
              A “day” here means the time from one sunrise to the next — 24 hours — rather than the
              slightly shorter time Earth takes to turn once against the stars. Because the Moon
              also moves along its orbit, a solar day runs a few minutes longer than a sidereal
              day.
            </p>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12 md:mt-16" y={28}>
        <DayLengthLab />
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
          Where the curve gets fuzzy
        </span>
        The early-Earth value near 6 hours is a broad estimate, and the future curve assumes
        today’s tidal braking rate stays constant — in reality, as the Moon recedes and ocean
        basins rearrange, the rate changes. A planet that never had a Moon is fuzzier still: its
        starting spin and ocean geometry are unknown, which is why the “Never had a Moon”
        scenario leaves the chart blank.
      </p>
    </div>
  )
}

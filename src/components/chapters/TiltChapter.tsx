import { Compass, Orbit, ThermometerSun } from 'lucide-react'
import { ChapterHeading } from '../ui/ChapterHeading'
import { Reveal } from '../ui/Reveal'
import { AxialTiltLab } from '../sims/AxialTiltLab'

const TAKEAWAYS = [
  {
    icon: Compass,
    title: 'Seasons are geometry',
    text: 'Seasons are not caused by Earth being closer to or farther from the Sun — our planet is actually nearest in early January. They come from tilt: the hemisphere leaning sunward gets longer, steeper daylight while the other leans away. More tilt means stronger seasonal swings.',
  },
  {
    icon: Orbit,
    title: 'The Moon is a long-term guard-rail',
    text: 'Earth’s spin makes it bulge at the equator, and the Moon’s gravity tugs on that bulge. Over millions of years, this torque helps keep the axis leaning within a tight band — roughly 22° to 24.6° — instead of wandering freely.',
  },
  {
    icon: ThermometerSun,
    title: 'Climate would feel it, eventually',
    text: 'If obliquity swung from near 0° to 85°, each hemisphere would take turns baking in long polar summers and freezing through dark winters. The long-term climate would be far harder to predict; the details for a Moonless Earth are genuinely uncertain.',
  },
]

export function TiltChapter() {
  return (
    <div className="container-x py-24 md:py-32">
      <ChapterHeading
        id="tilt-title"
        number="04"
        eyebrow="Earth’s Wobble"
        title={
          <>
            The long, slow <em className="font-light italic">wobble</em>
          </>
        }
        lede="Earth leans 23.4°, and that lean gives us seasons. The Moon helps keep the lean from wandering — not like a prop holding it up, but like a quiet anchor over millions of years."
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-7">
          <div className="prose-science max-w-2xl">
            <p>
              Earth does not spin upright. Its axis leans about <strong>23.4°</strong> away from
              perpendicular to its orbit. As Earth travels around the Sun, that tilt keeps
              pointing the same way in space, so first the Northern Hemisphere leans sunward, then
              the Southern Hemisphere does. Six months apart, the seasons trade places.
            </p>
            <p>
              Across millions of years, though, the lean is not perfectly constant. The Moon and
              Sun tug on Earth’s equatorial bulge and nudge the axis through a slow, rhythmic
              range of about <strong>22° to 24.6°</strong>. That gentle cycle, along with shifts
              in Earth’s orbit, is part of what paces the ice ages.
            </p>
            <p>
              Now remove the Moon. The largest, most persistent torque on that bulge disappears.
              In computer models, Earth’s tilt no longer stays in its narrow lane: over{' '}
              <strong>tens of millions of years</strong> it can wander chaotically across a zone
              stretching from nearly 0° to about 85°. That is not a forecast for next summer. It
              is the slowest consequence in this whole guide.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-5">
          <div className="panel-flat h-full p-5 md:p-6">
            <span className="note-label">Three things to hold on to</span>
            <div className="mt-5 space-y-5">
              <div>
                <h3 className="font-display text-[1.2rem] font-light leading-tight text-lunar/92">
                  23.4° is a small number with big consequences
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-[1.65] text-lunar/52">
                  The tropics get intense overhead sun; near the poles, daylight swings from
                  24 hours in summer to nothing in winter. Tilt is what spreads that sunlight
                  into seasons.
                </p>
              </div>
              <div className="h-px bg-lunar/10" aria-hidden="true" />
              <div>
                <h3 className="font-display text-[1.2rem] font-light leading-tight text-lunar/92">
                  Stabilising is not the same as holding up
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-[1.65] text-lunar/52">
                  Earth would not topple like a spinning top without the Moon. The Moon mainly
                  keeps the tilt from drifting far over very long stretches of time.
                </p>
              </div>
              <div className="h-px bg-lunar/10" aria-hidden="true" />
              <div>
                <h3 className="font-display text-[1.2rem] font-light leading-tight text-lunar/92">
                  Today’s tilt would barely budge
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-[1.65] text-lunar/52">
                  If the Moon vanished tonight, Earth would keep leaning at 23.4° for an
                  unimaginably long time. The drama is measured in millions of years.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12 md:mt-16" y={28}>
        <AxialTiltLab />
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
          Model check
        </span>
        The chaotic obliquity zone comes from Laskar, Joutel &amp; Robutel’s 1993 <em>Nature</em>{' '}
        paper, which removed the Moon in orbital integrations. The exact outcome for an Earth
        that never had a Moon would also depend on how that Earth formed and what the rest of
        the Solar System looked like. Treat the 0°–85° zone as a warning about instability, not
        a precise itinerary.
      </p>
    </div>
  )
}

import { Compass, Lightbulb, Orbit, SlidersHorizontal } from 'lucide-react'
import { ChapterHeading } from '../ui/ChapterHeading'
import { Reveal } from '../ui/Reveal'
import { SandboxLab } from '../sims/SandboxLab'

const LEVERS = [
  {
    name: 'Mass',
    effect: 'Heavier moons pull harder and shine brighter. Tidal force rises in step with mass; full-Moon light rises more gently.',
  },
  {
    name: 'Distance',
    effect: 'The steepest lever of all. Tidal pull falls with distance cubed, so moving the Moon halfway out cuts its tide-generating force to an eighth.',
  },
  {
    name: 'Tilt',
    effect: 'More axial tilt means more extreme seasons — long summer days and long winter nights at mid-latitudes.',
  },
  {
    name: 'Day length',
    effect: 'Spin speed sets the length of a day and the strength of the Coriolis deflection that helps organise weather and currents.',
  },
]

const TAKEAWAYS = [
  {
    icon: Orbit,
    title: 'Tides are exquisitely sensitive to distance',
    text: 'Moving the Moon just a little changes its tidal pull a lot — the inverse-cube law is why a closer Moon would have dominated Earth’s oceans far more dramatically in the distant past.',
  },
  {
    icon: Compass,
    title: 'Tilt and spin write the climate',
    text: 'A planet’s lean and rotation rate decide how sunlight is spread across its surface through the day and the year. Earth’s familiar 23.4° and 24 hours sit in a remarkably liveable middle ground.',
  },
  {
    icon: Lightbulb,
    title: 'Every world is a trade-off',
    text: 'A bright, close Moon would raise huge tides and light up the night; a distant, dim Moon would leave calmer seas and darker skies. Play with the levers and notice which Earth-like features depend on which.',
  },
]

export function SandboxChapter() {
  return (
    <div className="container-x py-24 md:py-32">
      <ChapterHeading
        id="sandbox-title"
        number="07"
        eyebrow="Planetary Sandbox"
        title={
          <>
            Build your own <em className="font-light italic">Earth</em>
          </>
        }
        lede="You have seen what happens when the Moon leaves. Now change the Moon itself. Five sliders, one planet, and a live orrery to show what each choice does to tides, seasons, spin and night."
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-7">
          <div className="prose-science max-w-2xl">
            <p>
              A planet is a system of trade-offs. The Moon’s mass and distance set how hard it
              tugs on the oceans and how brightly it lights the night. Earth’s tilt governs the
              seasons, and its spin sets the length of a day. Change any one of those numbers and
              the others do not stay still.
            </p>
            <p>
              The sandbox uses the same scaling relations as the earlier chapters: tidal force
              grows with mass and falls with the cube of distance; moonlight scales with how much
              sunlight the Moon reflects and falls with the square of distance; daylight hours
              follow from axial tilt. <strong>Presets</strong> jump to a few recognisable worlds,
              and every slider keeps the physics readouts live.
            </p>
            <p>
              It is a playground, not an oracle. A real planet’s climate depends on its
              atmosphere, oceans and orbit — but playing with the levers is the quickest way to
              feel why Earth’s particular balance of Moon, tilt and spin matters.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-5">
          <div className="panel-flat h-full p-5 md:p-6">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal size={15} strokeWidth={1.6} className="text-cyan/80" aria-hidden="true" />
              <span className="note-label">Five levers to try</span>
            </div>
            <dl className="mt-5 space-y-4">
              {LEVERS.map((lever) => (
                <div key={lever.name} className="flex gap-4">
                  <dt className="mono w-[4.6rem] shrink-0 pt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-cyan/70">
                    {lever.name}
                  </dt>
                  <dd className="text-[12.5px] leading-[1.65] text-lunar/58">{lever.effect}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12 md:mt-16" y={28}>
        <SandboxLab />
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
          Model limits
        </span>
        The sandbox holds the Moon at a fixed full-Moon phase when computing tidal peaks, ignores
        orbital eccentricity, and draws orbits at a compressed scale. Tidal peaks here correspond
        to today’s spring tides; everyday tides are smaller. Use the numbers to compare worlds with
        each other, not to predict your local tide table.
      </p>
    </div>
  )
}

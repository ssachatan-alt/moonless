import { Bird, Moon, MoonStar, Waves } from 'lucide-react'
import { ChapterHeading } from '../ui/ChapterHeading'
import { Reveal } from '../ui/Reveal'
import { EcosystemLab } from '../sims/EcosystemLab'

const PRINCIPLES = [
  {
    icon: MoonStar,
    title: 'The Moon is a clock and a lamp',
    text: 'For billions of years, life has evolved under two reliable rhythms from the Moon: a monthly cycle of light and dark nights, and a twice-monthly pulse of strong spring tides. Some species read those cues for spawning, navigating and hunting.',
  },
  {
    icon: Waves,
    title: 'Losing the Moon is not losing the night',
    text: 'Nocturnal life would not vanish — it would inherit a darker, steadier night. Some animals would lose a familiar calendar; others, like dung beetles, might find the Milky Way easier to read than ever.',
  },
  {
    icon: Bird,
    title: 'Small cues can carry big consequences',
    text: 'A single species such as the grunion shows how deeply a lunar-timed life cycle can run. But ecosystems are webs of backup cues — temperature, daylight, waves and chemistry — so the honest answer for most species is “it depends”.',
  },
]

export function LifeChapter() {
  return (
    <div className="container-x py-24 md:py-32">
      <ChapterHeading
        id="life-title"
        number="06"
        eyebrow="The Living World"
        title={
          <>
            Life in the <em className="font-light italic">dark</em>
          </>
        }
        lede="No creature evolved on a Moonless Earth. But many evolved with the Moon — reading its light and its tides like clock hands. Take those hands away and some lives would have to find a new rhythm."
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-7">
          <div className="prose-science max-w-2xl">
            <p>
              Evolution is a patient editor. Over billions of years, the Moon’s steady cycles —
              bright nights around Full Moon, dark nights around New Moon, strong spring tides
              every two weeks — became part of the background rhythm of the living world.
            </p>
            <p>
              Some of those links are startlingly direct. <strong>Grunion</strong> ride spring
              tides onto California beaches to spawn. Many <strong>corals</strong> release their
              eggs in a single synchronized night each year, timed in part by the lunar cycle.{' '}
              <strong>Sea turtle hatchlings</strong> use the brightest horizon to find the sea,
              and <strong>dung beetles</strong> can steer by the Moon — or, when it is absent, by
              the glow of the Milky Way.
            </p>
            <p>
              If the Moon vanished, none of these species would instantly change. What would
              shift is the environment they inherited: darker nights, weaker solar-only tides,
              and no lunar calendar. How each species would adapt — or whether it could — is
              where careful science meets honest uncertainty.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-5">
          <div className="panel-flat h-full p-5 md:p-6">
            <span className="note-label">Two kinds of lunar signal</span>
            <div className="mt-5 space-y-5">
              <div className="flex gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-lunar/15 text-cyan/85">
                  <Moon size={16} strokeWidth={1.6} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-[1.25rem] font-light leading-tight text-lunar/92">
                    A monthly light
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-[1.65] text-lunar/52">
                    Nights brighten and darken on a roughly 29.5-day cycle. Predators, prey and
                    navigators can all be tuned to it — and so can the species that hide from
                    moonlight.
                  </p>
                </div>
              </div>
              <div className="h-px bg-lunar/10" aria-hidden="true" />
              <div className="flex gap-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-lunar/15 text-cyan/85">
                  <Waves size={16} strokeWidth={1.6} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-[1.25rem] font-light leading-tight text-lunar/92">
                    A fortnightly tide
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-[1.65] text-lunar/52">
                    Spring tides arrive near New and Full Moon, then fade to neap tides a week
                    later. Entire life cycles — spawning at sea, hatching on beaches — can be
                    timed to that pulse.
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-6 border-t border-lunar/10 pt-4 text-[11.5px] leading-relaxed text-lunar/40">
              A darker night is not an empty one. How much a species depends on the Moon varies
              wildly, which is why the explorer below gives each one its own confidence label.
            </p>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12 md:mt-16" y={28}>
        <EcosystemLab />
      </Reveal>

      <div className="mt-14 grid gap-8 border-t border-lunar/12 pt-10 md:grid-cols-3 md:gap-10">
        {PRINCIPLES.map((item, index) => (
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
          Evidence check
        </span>
        The behaviours described here are observed on today’s Earth. What would happen to each
        species without the Moon is an inference from those observations — labelled “well
        documented”, “observed behaviour”, or “plausible — uncertain” in the explorer. Short-lived
        species can adapt over many generations; long-lived ones cannot. No experiment has ever
        removed the Moon, so treat ecosystem predictions as thoughtful scenarios, not forecasts.
      </p>
    </div>
  )
}

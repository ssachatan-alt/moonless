import { Eye, Moon, Sparkles, Star, Sun } from 'lucide-react'
import { ChapterHeading } from '../ui/ChapterHeading'
import { Reveal } from '../ui/Reveal'
import { NightLandscape } from '../sims/NightLandscape'

const GONE_WITH_THE_MOON = [
  {
    icon: Sun,
    label: 'Solar eclipses',
    text: 'No Moon, no object to slide in front of the Sun. Total solar eclipses are possible only because the Moon’s apparent size happens to match the Sun’s almost exactly.',
  },
  {
    icon: Moon,
    label: 'Lunar eclipses',
    text: 'Lunar eclipses happen when the Moon passes through Earth’s shadow. Remove the Moon and there is nothing to turn copper-red.',
  },
  {
    icon: Star,
    label: 'The monthly night-light',
    text: 'The bright nights around Full Moon would not return on a schedule. The night would be as dark as your distance from city lights allows — every night.',
  },
]

const INSIGHTS = [
  {
    icon: Sparkles,
    title: 'Faint stars return',
    text: 'A Full Moon’s glare drowns out the Milky Way for most city and suburban dwellers. With no Moon at all, dark-adapted eyes would see vastly more stars, a sharper Milky Way, and the faint glow of airglow and zodiacal light.',
  },
  {
    icon: Eye,
    title: 'Shadows lose their source',
    text: 'Sunlight is far too faint reflected off the Moon to light a landscape like day, but a bright Moon can cast soft shadows and give colour a washed-out, silvery look. Without it, the only natural night light is starlight, airglow, and the occasional aurora or lightning flash.',
  },
  {
    icon: Moon,
    title: 'The night stays alive',
    text: 'Darkness is not emptiness. Moonless nights are when many nocturnal animals do their most important work — hunting, migrating, spawning, navigating. Some evolved to read the Moon; others, like dung beetles, can steer by the Milky Way itself.',
  },
]

export function NightChapter() {
  return (
    <div className="container-x py-24 md:py-32">
      <ChapterHeading
        id="night-title"
        number="03"
        eyebrow="A Darker Night"
        title={
          <>
            The night, <em className="font-light italic">rewritten</em>
          </>
        }
        lede="Gravity works slowly. Light does not. If the Moon vanished tonight, this is the change you would notice before sunrise."
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-7">
          <div className="prose-science max-w-2xl">
            <p>
              The Moon makes no light of its own. It is a dusty, dark-grey world that reflects
              sunlight back at us — and not very efficiently. Even a brilliant Full Moon delivers
              only a tiny fraction of the daylight we get from the Sun.
            </p>
            <p>
              Yet for life on Earth, that sliver matters. A Full Moon can cast faint shadows, and
              its glare washes out faint stars across the sky. Around New Moon, when the Moon is
              lost in the Sun’s direction, clear nights away from city lights are already dark
              enough to reveal the Milky Way. A{' '}
              <strong>permanently moonless Earth would be that dark every clear night</strong> —
              with airglow, starlight and the zodiacal light as the only natural illumination.
            </p>
            <p>
              This is the one chapter where the thought experiment does not need millions of
              years. If the Moon disappeared at midnight, the sky would begin changing
              immediately.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-5">
          <div className="panel-flat h-full p-5 md:p-6">
            <span className="note-label">Gone with the Moon</span>
            <ul className="mt-5 space-y-5">
              {GONE_WITH_THE_MOON.map((item) => (
                <li key={item.label} className="flex gap-4">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-lunar/12 text-cyan/80">
                    <item.icon size={15} strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-[1.2rem] font-light leading-tight tracking-[-0.015em] text-lunar/92">
                      {item.label}
                    </h3>
                    <p className="mt-1 text-[12.5px] leading-[1.65] text-lunar/52">{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-12 md:mt-16" y={28}>
        <NightLandscape />
      </Reveal>

      <div className="mt-14 grid gap-8 border-t border-lunar/12 pt-10 md:grid-cols-3 md:gap-10">
        {INSIGHTS.map((insight, index) => (
          <Reveal key={insight.title} delay={index * 0.06}>
            <div className="flex items-center gap-3">
              <insight.icon size={16} strokeWidth={1.6} className="text-cyan/80" aria-hidden="true" />
              <span className="mono text-[9.5px] uppercase tracking-[0.2em] text-lunar/35">
                0{index + 1}
              </span>
            </div>
            <h3 className="mt-3 font-display text-[1.5rem] font-light leading-tight tracking-[-0.02em] text-lunar/92">
              {insight.title}
            </h3>
            <p className="mt-2.5 text-[13.5px] leading-[1.7] text-lunar/58">{insight.text}</p>
          </Reveal>
        ))}
      </div>

      <p className="mt-10 max-w-3xl border-l-2 border-cyan/40 pl-4 text-[12.5px] leading-relaxed text-lunar/45">
        <span className="mono mr-2 text-[9.5px] uppercase tracking-[0.18em] text-cyan/75">
          Reality check
        </span>
        Even on a moonless night, human eyes never see the sky as a camera does. It takes roughly
        20–30 minutes of darkness to adapt, and genuine natural light still comes from airglow,
        starlight, and the faint dust glow of the Solar System. The scene above exaggerates
        brightness and colour so the contrast is easy to see.
      </p>
    </div>
  )
}

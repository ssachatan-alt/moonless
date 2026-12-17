import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useCanvasScene } from '../../hooks/useCanvasScene'
import { drawEarthSphere, drawMoonPhase } from '../../lib/canvasEarth'
import {
  dayLengthForScenario,
  type DayLengthScenario,
} from '../../lib/physics'
import { clamp, cn, formatDayLength, formatTimeMyr, seededRandom } from '../../lib/utils'
import { Range } from '../ui/Range'
import { SimFrame } from '../ui/SimFrame'

const TWO_PI = Math.PI * 2

const STARS = (() => {
  const random = seededRandom(6151)
  return Array.from({ length: 115 }, () => ({
    x: random(),
    y: random(),
    radius: 0.5 + Math.pow(random(), 2.8) * 1.3,
    alpha: 0.2 + random() * 0.55,
    phase: random() * Math.PI * 2,
    speed: 0.5 + random() * 1.2,
  }))
})()

/* Non-linear time axis: 16 equal slider segments between these anchors (Myr). */
const TIME_KNOTS = [
  -4500, -4000, -3500, -3000, -2500, -2000, -1600, -1000, -620, -300, -100, -20, 0, 25, 75, 150, 250,
] as const
const LAST_KNOT = TIME_KNOTS.length - 1

function sliderToMyr(slider: number): number {
  const position = (clamp(slider, 0, 1000) / 1000) * LAST_KNOT
  const index = Math.min(LAST_KNOT - 1, Math.floor(position))
  const fraction = position - index
  return TIME_KNOTS[index] + (TIME_KNOTS[index + 1] - TIME_KNOTS[index]) * fraction
}

function myrToSlider(myr: number): number {
  if (myr <= TIME_KNOTS[0]) return 0
  if (myr >= TIME_KNOTS[LAST_KNOT]) return 1000
  for (let index = 0; index < LAST_KNOT; index += 1) {
    if (myr >= TIME_KNOTS[index] && myr <= TIME_KNOTS[index + 1]) {
      const fraction = (myr - TIME_KNOTS[index]) / (TIME_KNOTS[index + 1] - TIME_KNOTS[index])
      return ((index + fraction) / LAST_KNOT) * 1000
    }
  }
  return 1000
}

const TIME_TICKS = [
  { index: 0, label: '4.5 Ga', always: true },
  { index: 4, label: '2.5 Ga', always: false },
  { index: 6, label: '1.0 Ga', always: false },
  { index: 8, label: '620 Ma', always: true },
  { index: 10, label: '100 Ma', always: false },
  { index: 12, label: 'Today', always: true },
  { index: 14, label: '+75 Myr', always: false },
  { index: 16, label: '+250 Myr', always: true },
]

const TIME_PRESETS = [
  { label: '4.5 Ga', myr: -4500 },
  { label: '620 Ma', myr: -620 },
  { label: 'Today', myr: 0 },
  { label: '+250 Myr', myr: 250 },
]

const SCENARIOS: Array<{ id: DayLengthScenario; label: string; sub: string }> = [
  { id: 'present', label: 'With the Moon', sub: 'the real timeline' },
  { id: 'removed', label: 'Moon vanishes today', sub: 'lunar brake switched off' },
  { id: 'never', label: 'Never had a Moon', sub: 'hypothetical' },
]

const SCENARIO_BLURB: Record<DayLengthScenario, string> = {
  present:
    'For billions of years the Moon has been braking Earth’s spin. Its tides steal a sliver of rotational energy and hand it to the Moon’s orbit, pushing the Moon farther away and stretching our day.',
  removed:
    'The past stays exactly as it was. From today onward the lunar brake is gone, and only the Sun’s much weaker tides keep slowing Earth — the curve flattens out.',
  never:
    'An Earth that never had a Moon would be a different planet with a different formation history. Its spin would depend on how it formed and on solar tides alone, so there is no reliable curve to draw.',
}

/* Chart geometry */
const CHART = { W: 360, H: 154, left: 30, right: 354, top: 10, bottom: 132, yMin: 4, yMax: 27 }
const chartX = (slider: number) =>
  CHART.left + (slider / 1000) * (CHART.right - CHART.left)
const chartY = (hours: number) =>
  CHART.bottom -
  ((clamp(hours, CHART.yMin, CHART.yMax) - CHART.yMin) / (CHART.yMax - CHART.yMin)) *
    (CHART.bottom - CHART.top)

function buildDayPath(scenario: DayLengthScenario): string {
  let d = ''
  let started = false
  for (let i = 0; i <= 120; i += 1) {
    const slider = (i / 120) * 1000
    const value = dayLengthForScenario(sliderToMyr(slider), scenario)
    if (value == null) continue
    const x = chartX(slider)
    const y = chartY(value)
    d += `${started ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
    started = true
  }
  return d
}

function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours <= 0) return `${minutes} min`
  return `${hours} h ${minutes.toString().padStart(2, '0')} m`
}

function narrativeCopy(
  scenario: DayLengthScenario,
  myr: number,
  dayHours: number | null,
): string {
  if (scenario === 'never') {
    return 'No Moon ever? Then we cannot say how long a day would be. Without the giant impact that formed the Moon, Earth’s early spin could have been very different. Even the direction it formed in is an open question.'
  }
  if (scenario === 'removed') {
    if (myr <= -0.5) {
      return 'Before today, this is simply our real history. Removing the Moon now does not rewrite the past — the days of 21.9 hours at 620 million years ago still happened.'
    }
    if (Math.abs(myr) <= 0.5) {
      return 'Today: 24 hours. The Moon’s brake still works, but it is glacially slow — about 1.7 milliseconds added per century. Removing the Moon would not make Earth stop spinning.'
    }
    return 'With the lunar brake gone, solar tides would keep slowing Earth, but far more gently. In this schematic the day stretches only a little — Earth keeps turning, it just stops losing spin as fast.'
  }
  if (myr <= -3800) {
    return 'Deep in the Hadean, the Moon was freshly formed and far closer. Stronger lunar tides braked a younger, faster-spinning Earth — a day of roughly 6 hours in this rough model.'
  }
  if (Math.abs(myr + 620) < 18) {
    return 'About 620 million years ago: tidal rhythmites — layered rocks recording ancient tides — show the day lasted around 21.9 hours, and the year held more days than it does now.'
  }
  if (myr < -1) {
    return `About ${formatTimeMyr(myr)}: the Moon was closer than it is today, so its tides braked Earth more strongly. Days were shorter than 24 hours.`
  }
  if (Math.abs(myr) <= 0.5) {
    return 'Today: Earth turns once in 24 hours. Friction from the Moon’s tides lengthens the day by roughly 1.7 milliseconds per century — while pushing the Moon about 3.8 cm farther away each year.'
  }
  return `Projected forward ${Math.round(myr)} million years at the current tidal braking rate: the day keeps getting longer. A day of ${dayHours?.toFixed(1) ?? '—'} hours would be the result — a change of roughly ${formatMinutes(
    Math.round(((dayHours ?? 24) - 24) * 60),
  )}.`
}

export function DayLengthLab() {
  const { reduceMotion, moonPresent } = useApp()
  const [scenario, setScenario] = useState<DayLengthScenario>(() =>
    moonPresent ? 'present' : 'removed',
  )
  const [slider, setSlider] = useState(() => myrToSlider(0))
  const [playing, setPlaying] = useState(false)
  const spinRef = useRef(0)

  const myr = sliderToMyr(slider)
  const dayHours = dayLengthForScenario(myr, scenario)
  const diffMinutes = dayHours == null ? 0 : Math.round((dayHours - 24) * 60)
  const diffLabel =
    dayHours == null
      ? 'No defensible estimate'
      : Math.abs(diffMinutes) < 1
        ? 'Same as today'
        : `${diffMinutes > 0 ? '+' : '−'}${formatMinutes(Math.abs(diffMinutes))} vs today`

  /* Auto-play through the timeline */
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    let acc = 0
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      acc += dt
      if (acc >= 0.04) {
        const step = acc * 58
        acc = 0
        setSlider((previous) => (previous + step >= 1000 ? 0 : previous + step))
      }
      raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [playing])

  const jumpTo = (value: number) => {
    setPlaying(false)
    setSlider(value)
  }

  /* Moon is visible now if it is present today, or if the scenario removes it starting today. */
  const moonVisibleNow = scenario === 'present' || (scenario === 'removed' && myr <= 0.5)
  const illustrativeHours = dayHours ?? 8
  const spinSpeed = clamp(0.75 * Math.pow(24 / illustrativeHours, 2.2), 0.32, 2)

  const canvasRef = useCanvasScene((ctx, width, height, time, delta) => {
    const t = reduceMotion ? 0 : time

    const bg = ctx.createLinearGradient(0, 0, width, height)
    bg.addColorStop(0, '#070b18')
    bg.addColorStop(0.55, '#040711')
    bg.addColorStop(1, '#03050c')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)

    for (const star of STARS) {
      const alpha = star.alpha * (reduceMotion ? 0.9 : 0.68 + 0.32 * Math.sin(t * star.speed + star.phase))
      ctx.globalAlpha = alpha
      ctx.fillStyle = '#d7e3ff'
      ctx.fillRect(star.x * width, star.y * height, star.radius, star.radius)
    }
    ctx.globalAlpha = 1

    const cy = height * 0.52
    const R = clamp(Math.min(width * 0.19, height * 0.26), 48, 108)
    const cx = width * 0.56
    const sunX = width * 0.04
    const sunR = R * 0.62

    // Sun glare from the left edge
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const glowR = R * 3.4
    const glow = ctx.createRadialGradient(sunX, cy, sunR * 0.2, sunX, cy, glowR)
    glow.addColorStop(0, 'rgba(255, 220, 160, 0.48)')
    glow.addColorStop(0.28, 'rgba(255, 180, 100, 0.15)')
    glow.addColorStop(1, 'rgba(255, 150, 80, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(sunX, cy, glowR, 0, TWO_PI)
    ctx.fill()
    ctx.restore()

    const sunDisc = ctx.createRadialGradient(
      sunX - sunR * 0.2,
      cy - sunR * 0.2,
      sunR * 0.08,
      sunX,
      cy,
      sunR,
    )
    sunDisc.addColorStop(0, '#fff8ec')
    sunDisc.addColorStop(0.55, '#ffd28a')
    sunDisc.addColorStop(1, '#f29c55')
    ctx.fillStyle = sunDisc
    ctx.beginPath()
    ctx.arc(sunX, cy, sunR, 0, TWO_PI)
    ctx.fill()

    if (moonVisibleNow) {
      ctx.save()
      ctx.strokeStyle = 'rgba(217, 226, 242, 0.17)'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 6])
      ctx.beginPath()
      ctx.ellipse(cx, cy, R * 2.02, R * 0.66, -0.22, 0, TWO_PI)
      ctx.stroke()
      ctx.restore()
    }

    if (!reduceMotion) spinRef.current += delta * 0.85 * spinSpeed

    drawEarthSphere(ctx, cx, cy, R, {
      rotation: 0.6 + spinRef.current,
      tilt: -0.16,
      sunAngle: Math.PI,
      ambient: 0.1,
    })

    if (moonVisibleNow) {
      const orbitAngle = (reduceMotion ? 0.9 : 0.9 + t * 0.3) + 0.6
      const ox = Math.cos(orbitAngle) * R * 2.02
      const oy = Math.sin(orbitAngle) * R * 0.66
      const rot = -0.22
      const mx = cx + ox * Math.cos(rot) - oy * Math.sin(rot)
      const my = cy + ox * Math.sin(rot) + oy * Math.cos(rot)
      drawMoonPhase(ctx, mx, my, Math.max(9, R * 0.18), {
        phase: 0.5,
        brightness: 0.95,
        glow: 0.45,
      })
    }
  })

  /* Chart paths */
  const paths = useMemo(
    () => ({
      baseline: buildDayPath('present'),
      current: buildDayPath(scenario),
    }),
    [scenario],
  )
  const marker = dayHours == null ? null : { x: chartX(slider), y: chartY(dayHours) }
  const hasCurve = scenario !== 'never'

  const narrative = narrativeCopy(scenario, myr, dayHours)
  const scenarioMeta = SCENARIOS.find((item) => item.id === scenario) ?? SCENARIOS[0]

  return (
    <SimFrame
      label="Deep-time rotation lab"
      footnote="Approximate timeline · anchors: ~21.9 h at 620 Ma (tidal rhythmites; Williams 2000) and ~1.7 ms/century today (Stephenson et al. 2016) · early-Earth and future values are illustrative · spans are not to scale."
    >
      <div className="grid lg:grid-cols-[1.3fr_0.7fr]">
        {/* Canvas */}
        <div className="border-b border-lunar/10 lg:border-b-0 lg:border-r">
          <div className="sim-canvas-wrap relative min-h-[330px] sm:min-h-[400px] lg:min-h-[490px]">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`Illustration of a rotating, textured Earth lit by the Sun from the left${
                moonVisibleNow ? ', with the Moon orbiting nearby' : ', with no Moon'
              }. ${
                dayHours == null
                  ? 'The day length for a world that never had a Moon is unknown.'
                  : `The day length is shown as ${formatDayLength(dayHours)}.`
              } Spin speed is illustrative.`}
              className="absolute inset-0 h-full w-full"
            />
            <div className="pointer-events-none absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
              <span className="mono rounded-full border border-lunar/12 bg-space/55 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-lunar/55 backdrop-blur-sm">
                Spin speed illustrative
              </span>
              <span className="mono rounded-full border border-cyan/25 bg-cyan/[0.07] px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] text-cyan/90 backdrop-blur-sm">
                {dayHours == null ? 'Day length · unknown' : `1 day = ${formatDayLength(dayHours)}`}
              </span>
            </div>
            <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4">
              <span className="mono rounded-full border border-lunar/12 bg-space/55 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-lunar/55 backdrop-blur-sm">
                Sunlight from the left
              </span>
              <span className="mono text-right text-[10px] tracking-[0.04em] text-lunar/60">
                {formatTimeMyr(myr)}
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-5 p-5 md:p-6">
          <div>
            <span className="note-label mb-2.5">Choose a scenario</span>
            <div className="panel-flat grid grid-cols-1 gap-1 p-1 sm:grid-cols-3 lg:grid-cols-1">
              {SCENARIOS.map((item) => {
                const active = scenario === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setScenario(item.id)}
                    className={cn(
                      'flex min-h-[44px] flex-col items-start justify-center rounded-none px-3 py-2 text-left transition-colors duration-300',
                      active
                        ? 'bg-lunar text-space'
                        : 'text-lunar/70 hover:bg-lunar/[0.06] hover:text-lunar',
                    )}
                  >
                    <span className="text-[12.5px] font-medium leading-tight">{item.label}</span>
                    <span
                      className={cn(
                        'mt-0.5 text-[10px] leading-tight',
                        active ? 'text-space/60' : 'text-lunar/38',
                      )}
                    >
                      {item.sub}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <Range
            label="Travel through time"
            value={slider}
            min={0}
            max={1000}
            step={1}
            accent={scenario === 'removed' ? '#FBBF24' : scenario === 'never' ? '#A78BFA' : '#67E8F9'}
            onChange={(value) => {
              setPlaying(false)
              setSlider(value)
            }}
            display={formatTimeMyr(myr)}
            hint="The timeline is stretched: recent history gets far more room than the deep past."
            valueText={formatTimeMyr(myr)}
          />

          <div className="relative h-4" aria-hidden="true">
            {TIME_TICKS.map((tick) => {
              const left = (tick.index / LAST_KNOT) * 100
              return (
                <span
                  key={tick.index}
                  className={cn(
                    'mono absolute top-0 -translate-x-1/2 whitespace-nowrap text-[8.5px] uppercase tracking-[0.08em] text-lunar/35',
                    !tick.always && 'hidden sm:inline',
                    tick.index === 0 && 'translate-x-0',
                    tick.index === LAST_KNOT && '-translate-x-full',
                    (tick.label === 'Today' || tick.label === '620 Ma') && 'text-lunar/65',
                  )}
                  style={{ left: `${left}%` }}
                >
                  {tick.label}
                </span>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="chip"
              aria-pressed={playing}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? <Pause size={11} strokeWidth={1.8} /> : <Play size={11} strokeWidth={1.8} />}
              {playing ? 'Pause timeline' : 'Play timeline'}
            </button>
            {TIME_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="chip"
                aria-pressed={Math.abs(myr - preset.myr) < Math.max(0.5, Math.abs(preset.myr) * 0.004)}
                onClick={() => jumpTo(myrToSlider(preset.myr))}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Readouts + chart */}
      <div className="grid border-t border-lunar/10 lg:grid-cols-[0.86fr_1.14fr]">
        <div className="border-b border-lunar/10 p-5 md:p-6 lg:border-b-0 lg:border-r">
          <span className="note-label">Length of one day</span>
          <p
            className={cn(
              'mono mt-3 text-[clamp(1.9rem,3.2vw,2.6rem)] leading-none tracking-[-0.02em]',
              dayHours == null ? 'text-violet-200/85' : 'text-lunar',
            )}
          >
            {dayHours == null ? 'Unknown' : formatDayLength(dayHours)}
          </p>
          <p className="mt-2.5 text-[12px] text-lunar/55">{diffLabel}</p>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-lunar/10 pt-4">
            <div>
              <dt className="text-[10.5px] leading-snug text-lunar/40">Time</dt>
              <dd className="mt-1 text-[12.5px] leading-snug text-lunar/82">
                {formatTimeMyr(myr)}
              </dd>
            </div>
            <div>
              <dt className="text-[10.5px] leading-snug text-lunar/40">Spin relative to today</dt>
              <dd className="mt-1 text-[12.5px] leading-snug text-lunar/82">
                {dayHours == null ? 'Uncharted' : `${(24 / dayHours).toFixed(2)}×`}
              </dd>
            </div>
          </dl>

          <div className="mt-5 border-l-2 border-cyan/55 pl-3.5">
            <p className="text-[12.5px] leading-[1.65] text-lunar/68">{narrative}</p>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-lunar/38">
            {scenarioMeta.label}: {SCENARIO_BLURB[scenario]}
          </p>
        </div>

        <div className="p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="note-label">Day length through time</span>
            <div className="flex items-center gap-3.5 text-[10px] text-lunar/45">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-px w-3 border-t border-dashed border-lunar/50" />
                With Moon
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-[2px] w-3 rounded-full"
                  style={{
                    backgroundColor:
                      scenario === 'removed'
                        ? '#FBBF24'
                        : scenario === 'never'
                          ? '#A78BFA'
                          : '#67E8F9',
                  }}
                />
                {scenario === 'never' ? 'No curve' : 'Your scenario'}
              </span>
            </div>
          </div>

          <div className="relative mt-3">
            <svg
              viewBox={`0 0 ${CHART.W} ${CHART.H}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label={
                hasCurve
                  ? `Chart of day length over Earth's history. At this moment the model gives ${formatDayLength(
                      dayHours ?? 24,
                    )}.`
                  : 'Chart of day length over Earth’s history with no curve drawn, because a world that never had a Moon has no reliable day-length history.'
              }
            >
              {/* Y grid */}
              {[6, 12, 18, 24].map((hours) => (
                <g key={hours}>
                  <line
                    x1={CHART.left}
                    x2={CHART.right}
                    y1={chartY(hours)}
                    y2={chartY(hours)}
                    stroke="rgba(217,226,242,0.09)"
                    strokeWidth="1"
                  />
                  <text
                    x={CHART.left - 6}
                    y={chartY(hours) + 3}
                    textAnchor="end"
                    fontSize="8"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="rgba(217,226,242,0.4)"
                  >
                    {hours}h
                  </text>
                </g>
              ))}

              {/* X labels */}
              {[
                { slider: 0, label: '4.5 Ga', anchor: 'start' as const },
                { slider: 500, label: '620 Ma', anchor: 'middle' as const },
                { slider: 750, label: 'Today', anchor: 'middle' as const },
                { slider: 1000, label: '+250 Myr', anchor: 'end' as const },
              ].map((tick) => (
                <text
                  key={tick.label}
                  x={chartX(tick.slider)}
                  y={CHART.bottom + 15}
                  textAnchor={tick.anchor}
                  fontSize="8"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={
                    tick.label === 'Today'
                      ? 'rgba(217,226,242,0.7)'
                      : 'rgba(217,226,242,0.4)'
                  }
                >
                  {tick.label}
                </text>
              ))}

              {hasCurve && (
                <>
                  <line
                    x1={chartX(750)}
                    x2={chartX(750)}
                    y1={CHART.top}
                    y2={CHART.bottom}
                    stroke="rgba(217,226,242,0.16)"
                    strokeDasharray="2 4"
                    strokeWidth="1"
                  />
                  <path
                    d={paths.baseline}
                    fill="none"
                    stroke="rgba(217,226,242,0.42)"
                    strokeWidth="1.2"
                    strokeDasharray="4 5"
                    strokeLinecap="round"
                  />
                  {scenario !== 'present' && (
                    <path
                      d={paths.current}
                      fill="none"
                      stroke="#FBBF24"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {scenario === 'present' && (
                    <path
                      d={paths.current}
                      fill="none"
                      stroke="#67E8F9"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <line
                    x1={chartX(500)}
                    x2={chartX(500)}
                    y1={CHART.top}
                    y2={CHART.bottom}
                    stroke="rgba(217,226,242,0.08)"
                    strokeWidth="1"
                  />
                  <circle cx={chartX(500)} cy={chartY(21.9)} r="2.6" fill="#0b1026" stroke="rgba(217,226,242,0.65)" strokeWidth="1.2" />
                  <text
                    x={chartX(500) + 6}
                    y={chartY(21.9) - 6}
                    fontSize="8"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="rgba(217,226,242,0.55)"
                  >
                    21.9 h
                  </text>
                  {marker && (
                    <>
                      <line
                        x1={marker.x}
                        x2={marker.x}
                        y1={CHART.top}
                        y2={CHART.bottom}
                        stroke={
                          scenario === 'removed'
                            ? 'rgba(251,191,36,0.38)'
                            : 'rgba(103,232,249,0.34)'
                        }
                        strokeWidth="1"
                      />
                      <circle
                        cx={marker.x}
                        cy={marker.y}
                        r="8"
                        fill={
                          scenario === 'removed'
                            ? 'rgba(251,191,36,0.2)'
                            : 'rgba(103,232,249,0.2)'
                        }
                      />
                      <circle
                        cx={marker.x}
                        cy={marker.y}
                        r="3.4"
                        fill="#f5f8ff"
                        stroke={scenario === 'removed' ? '#FBBF24' : '#67E8F9'}
                        strokeWidth="1.4"
                      />
                    </>
                  )}
                </>
              )}
            </svg>

            {!hasCurve && (
              <div className="absolute inset-0 flex items-center justify-center px-4 pb-4 pt-1">
                <div className="max-w-[270px] border border-dashed border-violet-300/35 bg-space/80 px-4 py-3.5 text-center backdrop-blur-sm">
                  <p className="mono text-[9px] uppercase tracking-[0.18em] text-violet-200/80">
                    No reliable curve
                  </p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-lunar/55">
                    A planet that never had a Moon has no recorded spin history. We leave the
                    chart blank rather than invent one.
                  </p>
                </div>
              </div>
            )}
          </div>

          <p className="mt-3 text-[11.5px] leading-relaxed text-lunar/42">
            {scenario === 'never'
              ? 'Solar tides alone would still slow Earth over billions of years, but how fast depends on the ocean basins and on the planet’s starting spin. Both are unknown for a Moonless Earth.'
              : scenario === 'removed'
                ? 'The amber curve matches the real timeline up to today, then bends away: without lunar tides, the day grows far more slowly. Solar tides would still lengthen it — just not nearly as much. Schematic only.'
                : 'Anchor points: a rough ~6-hour Hadean day, ~21.9 hours at 620 million years ago from tidal rhythmites, 24 hours today, and a projection of about +1.2 hours over the next 250 million years at today’s braking rate.'}
          </p>
        </div>
      </div>
    </SimFrame>
  )
}

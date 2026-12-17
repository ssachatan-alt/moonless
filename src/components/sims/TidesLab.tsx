import { useEffect, useId, useMemo, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useCanvasScene } from '../../hooks/useCanvasScene'
import { drawEarthSphere, drawMoonPhase } from '../../lib/canvasEarth'
import {
  MOON_DISTANCE_KM,
  lunarTidalFactor,
  moonIllumination,
  moonPhaseName,
  solarTidalShare,
  springTideStrength,
  springTidalIndex,
  tidalEnvelope,
} from '../../lib/physics'
import { clamp, cn, formatInt, seededRandom } from '../../lib/utils'
import { Range } from '../ui/Range'
import { SimFrame } from '../ui/SimFrame'
import { Toggle } from '../ui/Toggle'

const STARS = (() => {
  const random = seededRandom(901)
  return Array.from({ length: 120 }, () => ({
    x: random(),
    y: random(),
    radius: 0.45 + Math.pow(random(), 3) * 1.25,
    alpha: 0.28 + random() * 0.62,
    speed: 0.5 + random() * 1.4,
    phase: random() * Math.PI * 2,
  }))
})()

const SYNODIC_SECONDS = 14
const DISTANCE_PRESETS = [
  { label: 'Today', value: 384_400 },
  { label: '300,000 km', value: 300_000 },
  { label: '550,000 km', value: 550_000 },
]

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10.5px] text-lunar/55">
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}

export function TidesLab() {
  const { reduceMotion, playTone } = useApp()
  const [moonOn, setMoonOn] = useState(true)
  const [distanceKm, setDistanceKm] = useState(MOON_DISTANCE_KM)
  const [phase, setPhase] = useState(0.04)
  const [playing, setPlaying] = useState(() => !reduceMotion)
  const gradientId = useId().replace(/:/g, '')

  const lunarFactor = moonOn ? lunarTidalFactor(distanceKm) : 0
  const peakIndex = springTidalIndex(lunarFactor)
  const moonShare = 1 - solarTidalShare(lunarFactor)
  const illumination = moonIllumination(phase)
  const phaseLabel = moonPhaseName(phase)
  const phaseValueText = moonOn
    ? `${phaseLabel}, ${Math.round(illumination * 100)} percent illuminated`
    : 'No Moon'

  /* Auto-orbit the Moon through a synodic month. ~25 UI updates/sec is smooth. */
  useEffect(() => {
    if (!playing || !moonOn) return
    let raf = 0
    let last = performance.now()
    let acc = 0
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      acc += dt
      if (acc >= 0.04) {
        const step = acc / SYNODIC_SECONDS
        acc = 0
        setPhase((previous) => (previous + step) % 1)
      }
      raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [playing, moonOn])

  const reset = () => {
    setMoonOn(true)
    setDistanceKm(MOON_DISTANCE_KM)
    setPhase(0.04)
    setPlaying(!reduceMotion)
  }

  /* ---------------- Canvas orrery ---------------- */
  const canvasRef = useCanvasScene((ctx, width, height, time) => {
    const t = reduceMotion ? 0 : time

    const bg = ctx.createLinearGradient(0, 0, 0, height)
    bg.addColorStop(0, '#030611')
    bg.addColorStop(0.55, '#060c1e')
    bg.addColorStop(1, '#03070f')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)

    // Stars
    for (const star of STARS) {
      const alpha =
        star.alpha * (reduceMotion ? 0.9 : 0.64 + 0.36 * Math.sin(t * star.speed + star.phase))
      ctx.globalAlpha = alpha
      ctx.fillStyle = '#dbe7ff'
      ctx.beginPath()
      ctx.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    const cx = width * 0.43
    const cy = height * 0.52
    const earthR = clamp(Math.min(width * 0.2, height * 0.25), 44, 102)
    const orbitR = earthR * 1.64
    const moonR = Math.max(12, earthR * 0.25)

    // Warm sunlight pouring in from the right edge.
    const sunX = width + earthR * 0.55
    const sunR = earthR * 2.7
    const sunGlow = ctx.createRadialGradient(sunX, cy, earthR * 0.1, sunX, cy, sunR)
    sunGlow.addColorStop(0, 'rgba(255, 243, 220, 0.95)')
    sunGlow.addColorStop(0.15, 'rgba(255, 208, 145, 0.5)')
    sunGlow.addColorStop(0.45, 'rgba(255, 168, 92, 0.12)')
    sunGlow.addColorStop(1, 'rgba(255, 150, 80, 0)')
    ctx.fillStyle = sunGlow
    ctx.beginPath()
    ctx.arc(sunX, cy, sunR, 0, Math.PI * 2)
    ctx.fill()

    // Orbit path
    ctx.save()
    ctx.strokeStyle = moonOn ? 'rgba(217, 226, 242, 0.17)' : 'rgba(217, 226, 242, 0.05)'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 7])
    ctx.beginPath()
    ctx.arc(cx, cy, orbitR, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    const elongation = phase * Math.PI * 2
    const mx = cx + Math.cos(elongation) * orbitR
    const my = cy - Math.sin(elongation) * orbitR

    // Faint alignment guides
    ctx.save()
    ctx.setLineDash([2, 6])
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(255, 205, 140, 0.12)'
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(Math.min(width, cx + orbitR * 1.1), cy)
    ctx.stroke()
    if (moonOn) {
      ctx.strokeStyle = 'rgba(217, 226, 242, 0.13)'
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(mx, my)
      ctx.stroke()
    }
    ctx.restore()

    // Exaggerated ocean envelope: lunar + solar tidal bulges as one shape.
    const lunarAmp = moonOn ? 0.15 * lunarFactor : 0
    const solarAmp = 0.068
    ctx.save()
    ctx.beginPath()
    const segments = 140
    for (let i = 0; i <= segments; i += 1) {
      const theta = (i / segments) * Math.PI * 2
      const r =
        earthR *
        (1 +
          lunarAmp * Math.cos(2 * (theta - elongation)) +
          solarAmp * Math.cos(2 * theta))
      const px = cx + Math.cos(theta) * r
      const py = cy + Math.sin(theta) * r
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    const reach = earthR * (1 + lunarAmp + solarAmp + 0.02)
    const water = ctx.createRadialGradient(cx, cy, earthR * 0.86, cx, cy, reach)
    water.addColorStop(0, 'rgba(56, 132, 255, 0.05)')
    water.addColorStop(0.55, 'rgba(74, 158, 255, 0.2)')
    water.addColorStop(1, 'rgba(103, 232, 249, 0.45)')
    ctx.fillStyle = water
    ctx.shadowColor = 'rgba(103, 232, 249, 0.5)'
    ctx.shadowBlur = 20
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.lineWidth = 1.25
    ctx.strokeStyle = 'rgba(130, 226, 255, 0.8)'
    ctx.stroke()
    ctx.restore()

    // The real textured Earth, lit from the Sun's direction.
    drawEarthSphere(ctx, cx, cy, earthR, {
      rotation: reduceMotion ? 1.1 : 1.1 + t * 0.05,
      sunAngle: 0,
      ambient: 0.12,
    })

    // Moon with its true phase; a dashed ring keeps New Moon findable.
    if (moonOn) {
      drawMoonPhase(ctx, mx, my, moonR, { phase, brightness: 1, glow: 0.62 })
      if (illumination < 0.05) {
        ctx.save()
        ctx.strokeStyle = 'rgba(217, 226, 242, 0.42)'
        ctx.lineWidth = 1
        ctx.setLineDash([3, 4])
        ctx.beginPath()
        ctx.arc(mx, my, moonR + 3.5, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
    }
  })

  /* ---------------- Month curve ---------------- */
  const chart = useMemo(() => {
    const W = 360
    const H = 136
    const top = 8
    const bottom = 128
    const yMax = 2
    const toY = (value: number) => bottom - (clamp(value, 0, yMax) / yMax) * (bottom - top)
    const build = (factor: number) => {
      let d = ''
      for (let i = 0; i <= 96; i += 1) {
        const p = i / 96
        const x = p * W
        const y = toY(tidalEnvelope(factor, p))
        d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
      }
      return d
    }
    const current = build(lunarFactor)
    const baseline = build(1)
    const phaseNorm = ((phase % 1) + 1) % 1
    return {
      W,
      H,
      top,
      bottom,
      midY: (top + bottom) / 2,
      current,
      baseline,
      area: `${current}L${W} ${bottom}L0 ${bottom}Z`,
      dotX: phaseNorm * W,
      dotY: toY(tidalEnvelope(lunarFactor, phaseNorm)),
    }
  }, [lunarFactor, phase])

  const statusText = useMemo(() => {
    if (!moonOn) {
      return `With the Moon switched off, only the Sun raises tides. Peak tidal forcing drops to ${peakIndex.toFixed(2)}× today’s spring tide, and the spring–neap rhythm vanishes — every month would look the same.`
    }
    const alignment = springTideStrength(phase)
    if (alignment > 0.72) {
      return `${phaseLabel}: the Sun and Moon pull along nearly the same line, so their bulges add. This is a spring tide — about ${peakIndex.toFixed(2)}× today’s spring-tide forcing at this distance.`
    }
    if (alignment < 0.28) {
      return `${phaseLabel}: the Sun pulls at right angles to the Moon, so the two bulges partly cancel. This is a neap tide — the quiet end of the lunar month’s rhythm.`
    }
    return `${phaseLabel}: halfway between spring and neap tides. The ocean envelope is turning as the Moon laps Earth every 29.5 days.`
  }, [lunarFactor, moonOn, peakIndex, phase, phaseLabel])

  const distanceInsight =
    moonOn && Math.abs(distanceKm - 384_400) > 10_000
      ? distanceKm < 384_400
        ? `${formatInt(384_400 - distanceKm)} km closer makes the Moon’s tidal pull ${lunarFactor.toFixed(2)}× stronger — inverse-cube scaling is steep.`
        : `${formatInt(distanceKm - 384_400)} km farther drops the Moon’s tidal pull to ${lunarFactor.toFixed(2)}× today’s — inverse-cube scaling bites quickly.`
      : null

  const handleMoonToggle = (next: boolean) => {
    setMoonOn(next)
    if (!next) setPlaying(false)
    playTone(next ? 293.66 : 98, 0.8, 0.025)
  }

  const canvasLabel = moonOn
    ? `Stylised top-down diagram: a rotating Earth ringed by a cyan ocean tide envelope, with the ${phaseLabel} Moon orbiting at ${formatInt(distanceKm)} kilometres.`
    : 'Stylised diagram of Earth with a weak, solar-only ocean tide bulge. The Moon has been removed.'

  return (
    <SimFrame
      label="Tide laboratory"
      actions={
        <button
          type="button"
          onClick={reset}
          className="icon-btn h-9 w-9"
          aria-label="Reset tide simulation"
          title="Reset"
        >
          <RotateCcw size={14} strokeWidth={1.6} />
        </button>
      }
      footnote="Idealised point-mass model · tidal forcing ∝ mass / distance³ · ocean bulge and distances exaggerated · real tides depend on coastlines, ocean-basin resonance, and weather."
    >
      <div className="grid lg:grid-cols-[1.32fr_0.68fr]">
        {/* Scene */}
        <div className="border-b border-lunar/10 lg:border-b-0 lg:border-r">
          <div className="sim-canvas-wrap relative min-h-[360px] sm:min-h-[440px] lg:min-h-[560px]">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={canvasLabel}
              className="absolute inset-0 h-full w-full"
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="mono rounded-full border border-lunar/12 bg-space/55 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-lunar/55 backdrop-blur-sm">
                  Orrery view · not to scale
                </span>
                <span
                  className={cn(
                    'mono rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] backdrop-blur-sm',
                    moonOn
                      ? 'border-cyan/25 bg-cyan/[0.07] text-cyan/90'
                      : 'border-rose-300/25 bg-rose-400/[0.07] text-rose-200/85',
                  )}
                >
                  {moonOn
                    ? `${phaseLabel} · ${Math.round(illumination * 100)}% lit`
                    : 'Moon removed'}
                </span>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <LegendDot color="#67E8F9" label="Ocean envelope (exaggerated)" />
                  <LegendDot color="#FFD9A0" label="Sunlight from the right" />
                </div>
                <span className="mono rounded-full border border-lunar/10 bg-space/55 px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] text-lunar/55 backdrop-blur-sm">
                  {moonOn ? `${formatInt(distanceKm)} km` : 'Solar tides only'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-5 p-5 md:p-6">
          <Toggle
            checked={moonOn}
            onChange={handleMoonToggle}
            label="Moon present"
            description="Switch it off to isolate the Sun’s tides."
          />

          <div className="h-px bg-lunar/10" aria-hidden="true" />

          <Range
            label="Moon’s distance from Earth"
            value={distanceKm}
            min={300_000}
            max={550_000}
            step={1000}
            onChange={(value) => setDistanceKm(value)}
            display={`${formatInt(distanceKm)} km`}
            minLabel="300,000 km"
            maxLabel="550,000 km"
            disabled={!moonOn}
            hint="Tidal force follows an inverse-cube law: bring the Moon twice as close and its pull grows eightfold."
            valueText={`${formatInt(distanceKm)} kilometres from Earth`}
          />

          <Range
            label="Lunar phase"
            value={phase}
            min={0}
            max={1}
            step={0.002}
            accent="#A78BFA"
            onChange={(value) => {
              setPhase(value)
              setPlaying(false)
            }}
            display={
              moonOn ? `${phaseLabel} · ${Math.round(illumination * 100)}%` : 'No Moon'
            }
            minLabel="New Moon"
            maxLabel="New Moon"
            disabled={!moonOn}
            hint="Spring tides arrive at New and Full Moon, when the Sun and Moon line up."
            valueText={phaseValueText}
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="chip"
              aria-pressed={playing && moonOn}
              disabled={!moonOn}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing && moonOn ? (
                <Pause size={11} strokeWidth={1.8} />
              ) : (
                <Play size={11} strokeWidth={1.8} />
              )}
              {playing && moonOn ? 'Pause orbit' : 'Play orbit'}
            </button>
          </div>

          <div>
            <span className="note-label mb-2">Distance presets</span>
            <div className="flex flex-wrap gap-2">
              {DISTANCE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  className="chip"
                  aria-pressed={moonOn && Math.abs(distanceKm - preset.value) < 500}
                  disabled={!moonOn}
                  onClick={() => setDistanceKm(preset.value)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Readouts + month curve */}
      <div className="grid border-t border-lunar/10 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="border-b border-lunar/10 p-5 md:p-6 lg:border-b-0 lg:border-r">
          <span className="note-label mb-4">Live readouts</span>
          <dl className="grid grid-cols-2 gap-x-5 gap-y-5">
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">
                Lunar tidal force vs today
              </dt>
              <dd className="mono mt-1.5 text-[1.55rem] leading-none text-lunar">
                {lunarFactor.toFixed(2)}
                <span className="text-[0.95rem] text-lunar/50">×</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">
                Peak forcing vs today’s spring tide
              </dt>
              <dd className="mono mt-1.5 text-[1.55rem] leading-none text-cyan">
                {peakIndex.toFixed(2)}
                <span className="text-[0.95rem] text-cyan/55">×</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">
                Moon’s share of tidal forcing
              </dt>
              <dd className="mono mt-1.5 text-[1.55rem] leading-none text-lunar">
                {Math.round(moonShare * 100)}
                <span className="text-[0.95rem] text-lunar/50">%</span>
                <span className="ml-2 text-[10px] tracking-[0.06em] text-lunar/38">
                  Sun {Math.round((1 - moonShare) * 100)}%
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">
                Toy spring range, if today’s were 3.0 m
              </dt>
              <dd className="mono mt-1.5 text-[1.55rem] leading-none text-lunar">
                {(3 * peakIndex).toFixed(1)}
                <span className="text-[0.95rem] text-lunar/50"> m</span>
              </dd>
            </div>
          </dl>

          <div className="mt-5 border-l-2 border-cyan/55 pl-3.5">
            <p className="text-[12.5px] leading-[1.65] text-lunar/68">{statusText}</p>
          </div>
          {distanceInsight && (
            <p className="mt-3 text-[11.5px] leading-relaxed text-lunar/45">
              {distanceInsight}
            </p>
          )}
        </div>

        <div className="p-5 md:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="note-label">Tidal forcing across one lunar month</span>
            <div className="flex items-center gap-3.5 text-[10px] text-lunar/45">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-px w-3 border-t border-dashed border-lunar/50" />
                Today
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-3 rounded-full bg-cyan" />
                Your setup
              </span>
            </div>
          </div>

          <div className="flex gap-2.5">
            <div className="mono flex flex-col justify-between py-0.5 text-[9px] text-lunar/32">
              <span>2×</span>
              <span>1×</span>
              <span>0</span>
            </div>
            <div className="min-w-0 flex-1">
              <svg
                viewBox={`0 0 ${chart.W} ${chart.H}`}
                className="h-auto w-full overflow-visible"
                role="img"
                aria-label={`Line chart of relative tidal forcing over one lunar month. Today's Moon oscillates between 0.37 and 1.00. Your setup peaks at ${springTidalIndex(lunarFactor).toFixed(2)} at spring tide and ${moonOn ? 'dips at neap tide' : 'is flat because only the Sun pulls'}.`}
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#67E8F9" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[chart.top, chart.midY, chart.bottom].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    x2={chart.W}
                    y1={y}
                    y2={y}
                    stroke="rgba(217,226,242,0.09)"
                    strokeWidth="1"
                  />
                ))}
                <line
                  x1="0"
                  x2={chart.W}
                  y1={chart.midY}
                  y2={chart.midY}
                  stroke="rgba(217,226,242,0.16)"
                  strokeDasharray="2 5"
                  strokeWidth="1"
                />
                <path d={chart.area} fill={`url(#${gradientId})`} />
                <path
                  d={chart.baseline}
                  fill="none"
                  stroke="rgba(217,226,242,0.4)"
                  strokeWidth="1.2"
                  strokeDasharray="4 5"
                  strokeLinecap="round"
                />
                <path
                  d={chart.current}
                  fill="none"
                  stroke="#67E8F9"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1={chart.dotX}
                  x2={chart.dotX}
                  y1={chart.top}
                  y2={chart.bottom}
                  stroke="rgba(167,139,250,0.35)"
                  strokeWidth="1"
                />
                <circle
                  cx={chart.dotX}
                  cy={chart.dotY}
                  r="7.5"
                  fill="rgba(167,139,250,0.22)"
                />
                <circle cx={chart.dotX} cy={chart.dotY} r="3.6" fill="#e9e2ff" />
              </svg>
              <div className="mono mt-1.5 flex justify-between text-[9px] uppercase tracking-[0.08em] text-lunar/32">
                <span>New</span>
                <span>1st qtr</span>
                <span>Full</span>
                <span>Last qtr</span>
                <span>New</span>
              </div>
            </div>
          </div>

          <p className="mt-4 text-[11.5px] leading-relaxed text-lunar/42">
            Idealised forcing, not a tide table. The dotted baseline is today’s Moon at 384,400
            km; the cyan curve is your setup. Real coasts amplify, delay, or cancel these
            signals — the Bay of Fundy’s huge tides and the Mediterranean’s tiny ones come
            from the shape of the ocean basin, not from a stronger Moon.
          </p>
        </div>
      </div>
    </SimFrame>
  )
}

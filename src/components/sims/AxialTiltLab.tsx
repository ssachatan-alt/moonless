import { useId, useMemo, useState } from 'react'
import { ShieldCheck, ShieldOff } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useCanvasScene } from '../../hooks/useCanvasScene'
import { drawEarthSphere, drawMoonPhase } from '../../lib/canvasEarth'
import { daylightHours } from '../../lib/physics'
import { clamp, cn, degToRad, seededRandom } from '../../lib/utils'
import { Range } from '../ui/Range'
import { SimFrame } from '../ui/SimFrame'
import { Toggle } from '../ui/Toggle'

const TWO_PI = Math.PI * 2

const STARS = (() => {
  const random = seededRandom(4404)
  return Array.from({ length: 95 }, () => ({
    x: random(),
    y: random(),
    radius: 0.5 + Math.pow(random(), 2.8) * 1.3,
    alpha: 0.2 + random() * 0.55,
    phase: random() * Math.PI * 2,
    speed: 0.5 + random() * 1.2,
  }))
})()

const TILT_PRESETS = [
  { label: 'Today · 23.4°', value: 23.4 },
  { label: 'Upright · 0°', value: 0 },
  { label: 'Steep · 45°', value: 45 },
  { label: 'Extreme · 80°', value: 80 },
]

/* Chart geometry: 0 → 100 million years into the future, 0° → 90° tilt. */
const CHART = { W: 360, H: 164, left: 30, right: 354, top: 10, bottom: 132 }
const chartToX = (myr: number) => CHART.left + (myr / 100) * (CHART.right - CHART.left)
const chartToY = (deg: number) => CHART.bottom - (clamp(deg, 0, 90) / 90) * (CHART.bottom - CHART.top)

const STABLE_PATH = (() => {
  let d = ''
  for (let i = 0; i <= 120; i += 1) {
    const myr = (i / 120) * 100
    const deg = 23.3 + 1.08 * Math.sin(myr * 0.19 + 0.4) * Math.cos(myr * 0.07)
    d += `${i === 0 ? 'M' : 'L'}${chartToX(myr).toFixed(1)} ${chartToY(deg).toFixed(1)}`
  }
  return d
})()

const CHAOS_PATH = (() => {
  const random = seededRandom(5)
  let d = ''
  const samples = 84
  for (let i = 0; i <= samples; i += 1) {
    const myr = (i / samples) * 100
    const wave =
      0.55 * Math.sin(i * 0.52 + 0.6) +
      0.34 * Math.sin(i * 1.37 + 1.9) +
      (random() - 0.5) * 0.52
    const deg = 43 + clamp(wave, -1, 1) * 39
    d += `${i === 0 ? 'M' : 'L'}${chartToX(myr).toFixed(1)} ${chartToY(deg).toFixed(1)}`
  }
  return d
})()

export function AxialTiltLab() {
  const { reduceMotion } = useApp()
  const [tiltDeg, setTiltDeg] = useState(23.4)
  const [moonOn, setMoonOn] = useState(true)
  const gradientId = useId().replace(/:/g, '')

  const tiltRad = degToRad(tiltDeg)

  /* ---------------- Canvas: tilted, rotating Earth ---------------- */
  const canvasRef = useCanvasScene((ctx, width, height, time) => {
    const t = reduceMotion ? 0 : time

    const bg = ctx.createLinearGradient(0, 0, width, height)
    bg.addColorStop(0, '#070b18')
    bg.addColorStop(0.5, '#040711')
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
    const R = clamp(Math.min(width * 0.15, height * 0.235), 42, 106)
    const cx = width * 0.62
    const sunX = width * 0.055
    const sunR = R * 0.62

    // Warm glare from the Sun at the left edge.
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const glowR = R * 3.3
    const glow = ctx.createRadialGradient(sunX, cy, sunR * 0.2, sunX, cy, glowR)
    glow.addColorStop(0, 'rgba(255, 220, 160, 0.5)')
    glow.addColorStop(0.28, 'rgba(255, 180, 100, 0.16)')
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

    // Parallel rays of sunlight.
    const rayStart = sunX + sunR + Math.max(6, width * 0.02)
    const rayEnd = Math.max(rayStart + 14, cx - R * 1.58)
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 216, 158, 0.24)'
    ctx.lineWidth = 1
    for (let i = 0; i < 5; i += 1) {
      const y = cy + (i - 2) * R * 0.44
      ctx.beginPath()
      ctx.moveTo(rayStart, y)
      ctx.lineTo(rayEnd, y)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(rayEnd - 6, y - 3)
      ctx.lineTo(rayEnd, y)
      ctx.lineTo(rayEnd - 6, y + 3)
      ctx.stroke()
    }
    ctx.restore()

    // Moon's orbit if the stabilizer is switched on.
    if (moonOn) {
      ctx.save()
      ctx.strokeStyle = 'rgba(217, 226, 242, 0.17)'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 6])
      ctx.beginPath()
      ctx.ellipse(cx, cy, R * 1.98, R * 0.64, -0.24, 0, TWO_PI)
      ctx.stroke()
      ctx.restore()
    }

    // Earth — tilt leans the north pole toward the Sun (left) by -tiltRad.
    const signedTilt = -tiltRad
    drawEarthSphere(ctx, cx, cy, R, {
      rotation: reduceMotion ? 0.7 : 0.7 + t * 0.055,
      tilt: signedTilt,
      sunAngle: Math.PI,
      ambient: 0.1,
    })

    // Orbiting Moon
    if (moonOn) {
      const orbitAngle = (reduceMotion ? 0.7 : 0.7 + t * 0.42) + 0.6
      const ox = Math.cos(orbitAngle) * R * 1.98
      const oy = Math.sin(orbitAngle) * R * 0.64
      const rot = -0.24
      const mx = cx + ox * Math.cos(rot) - oy * Math.sin(rot)
      const my = cy + ox * Math.sin(rot) + oy * Math.cos(rot)
      drawMoonPhase(ctx, mx, my, Math.max(9, R * 0.17), {
        phase: 0.5,
        brightness: 0.95,
        glow: 0.42,
      })
    }

    // Axis direction (north pole) and equator direction
    const axisX = Math.sin(signedTilt)
    const axisY = -Math.cos(signedTilt)
    const eqX = Math.cos(signedTilt)
    const eqY = Math.sin(signedTilt)

    // Equator
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cx - eqX * R * 0.99, cy - eqY * R * 0.99)
    ctx.lineTo(cx + eqX * R * 0.99, cy + eqY * R * 0.99)
    ctx.stroke()
    ctx.restore()

    // Axis line
    ctx.save()
    ctx.strokeStyle = 'rgba(230, 238, 252, 0.72)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(cx - axisX * R * 1.58, cy - axisY * R * 1.58)
    ctx.lineTo(cx + axisX * R * 1.58, cy + axisY * R * 1.58)
    ctx.stroke()
    ctx.fillStyle = '#eef3fb'
    ctx.beginPath()
    ctx.arc(cx + axisX * R * 1.58, cy + axisY * R * 1.58, 2.3, 0, TWO_PI)
    ctx.fill()
    ctx.restore()

    // Vertical reference + tilt arc + label
    ctx.save()
    ctx.setLineDash([3, 5])
    ctx.strokeStyle = 'rgba(217, 226, 242, 0.26)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx, cy - R * 1.56)
    ctx.stroke()
    ctx.restore()

    if (tiltDeg > 1) {
      const start = -Math.PI / 2
      const end = -Math.PI / 2 + signedTilt
      const arcR = R * 1.28
      ctx.save()
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.arc(cx, cy, arcR, Math.min(start, end), Math.max(start, end))
      ctx.stroke()
      ctx.restore()

      const mid = (start + end) / 2
      const labelR = arcR + Math.max(16, R * 0.17)
      ctx.save()
      ctx.font = '500 11px "IBM Plex Mono", ui-monospace, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(103, 232, 249, 0.92)'
      ctx.fillText(
        `${tiltDeg.toFixed(1)}°`,
        cx + Math.cos(mid) * labelR,
        cy + Math.sin(mid) * labelR,
      )
      ctx.restore()
    }

    // Pole letters
    ctx.save()
    ctx.font = '500 9px "IBM Plex Mono", ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(217, 226, 242, 0.78)'
    ctx.fillText(
      'N',
      cx + axisX * (R * 1.58 + 11),
      cy + axisY * (R * 1.58 + 11),
    )
    ctx.fillStyle = 'rgba(217, 226, 242, 0.45)'
    ctx.fillText(
      'S',
      cx - axisX * (R * 1.58 + 11),
      cy - axisY * (R * 1.58 + 11),
    )
    ctx.restore()
  })

  /* ---------------- Readouts ---------------- */
  const june = daylightHours(45, tiltDeg)
  const december = daylightHours(45, -tiltDeg)
  const extreme = tiltDeg >= 60

  const seasonCopy = useMemo(() => {
    if (tiltDeg < 2) {
      return 'With almost no tilt, the Sun stays over the equator all year. Every latitude gets roughly 12 hours of daylight, every day — seasons would be driven by something other than tilt.'
    }
    if (tiltDeg <= 35) {
      return `At ${tiltDeg.toFixed(1)}°, summer days at 45°N stretch to ${june.toFixed(1)} hours and winter days shrink to ${december.toFixed(1)}. Earth’s real 23.4° tilt gives us seasons that are strong enough to matter, gentle enough to keep the planet liveable.`
    }
    return `At ${tiltDeg.toFixed(1)}°, the seasonal contrast grows fierce.${
      extreme
        ? ` At 45°N the Sun would stay above the horizon for the whole June solstice (${june.toFixed(0)} h of daylight) and not rise at all around December (${december.toFixed(0)} h).`
        : ` Summer daylight at 45°N reaches ${june.toFixed(1)} hours while winter shrinks to ${december.toFixed(1)}.`
    }`
  }, [december, extreme, june, tiltDeg])

  const daylightRows = [
    { label: 'June solstice', sub: 'Sun farthest north', hours: june, bar: 'bg-amber-300/80' },
    { label: 'Equinox', sub: 'Sun over the equator', hours: 12, bar: 'bg-lunar/45' },
    { label: 'December solstice', sub: 'Sun farthest south', hours: december, bar: 'bg-earth/80' },
  ]

  return (
    <SimFrame
      label="Axial tilt laboratory"
      footnote="Schematic · spherical planet, no atmosphere, no refraction · daylight hours are approximated for latitude 45°N · deep-time result summarises Laskar, Joutel & Robutel (1993), not a live N-body simulation."
    >
      <div className="grid lg:grid-cols-[1.3fr_0.7fr]">
        {/* Canvas */}
        <div className="border-b border-lunar/10 lg:border-b-0 lg:border-r">
          <div className="sim-canvas-wrap relative min-h-[330px] sm:min-h-[400px] lg:min-h-[500px]">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`Side-view diagram of the Sun on the left and Earth on the right, its axis tilted ${tiltDeg.toFixed(
                1,
              )} degrees from vertical. ${
                moonOn ? 'The Moon orbits Earth, representing its long-term stabilizing effect.' : 'The Moon is removed.'
              }`}
              className="absolute inset-0 h-full w-full"
            />
            <div className="pointer-events-none absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
              <span className="mono rounded-full border border-lunar/12 bg-space/55 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-lunar/55 backdrop-blur-sm">
                Side view · not to scale
              </span>
              <span
                className={cn(
                  'mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] backdrop-blur-sm',
                  moonOn
                    ? 'border-cyan/25 bg-cyan/[0.07] text-cyan/90'
                    : 'border-aurora/40 bg-aurora/[0.1] text-violet-200/90',
                )}
              >
                {moonOn ? (
                  <ShieldCheck size={11} strokeWidth={1.8} />
                ) : (
                  <ShieldOff size={11} strokeWidth={1.8} />
                )}
                {moonOn ? 'Anchor on' : 'Anchor off'}
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-5 p-5 md:p-6">
          <Range
            label="Axial tilt"
            value={tiltDeg}
            min={0}
            max={85}
            step={0.1}
            accent="#67E8F9"
            onChange={setTiltDeg}
            display={`${tiltDeg.toFixed(1)}°`}
            minLabel="0° upright"
            maxLabel="85° almost sideways"
            hint="Tilt controls how strongly the Sun favours one hemisphere over the other as Earth travels around it."
            valueText={`${tiltDeg.toFixed(1)} degrees`}
          />

          <div>
            <span className="note-label mb-2">Try a tilt</span>
            <div className="flex flex-wrap gap-2">
              {TILT_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  className="chip"
                  aria-pressed={Math.abs(tiltDeg - preset.value) < 0.06}
                  onClick={() => setTiltDeg(preset.value)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-lunar/10" aria-hidden="true" />

          <Toggle
            checked={moonOn}
            onChange={setMoonOn}
            label="Moon’s long-term anchor"
            description="Show or hide the Moon’s stabilizing role over millions of years."
            accent="#67E8F9"
          />

          {!moonOn && (
            <div className="border-l-2 border-aurora/60 bg-aurora/[0.05] py-2.5 pl-3.5 pr-2">
              <p className="text-[12px] leading-[1.65] text-lunar/65">
                <span className="font-medium text-violet-200/90">No anchor.</span> Without the
                Moon, Earth’s obliquity could wander chaotically between nearly 0° and about 85°
                over tens of millions of years. The tilt would not snap — the chaos unfolds on
                geological timescales.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Readouts */}
      <div className="grid border-t border-lunar/10 lg:grid-cols-2">
        {/* Seasons */}
        <div className="border-b border-lunar/10 p-5 md:p-6 lg:border-b-0 lg:border-r">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="note-label">Daylight at 45°N</span>
            <span className="mono text-[9.5px] uppercase tracking-[0.12em] text-lunar/35">
              A mid-latitude example
            </span>
          </div>

          <div className="mt-5 space-y-4">
            {daylightRows.map((row) => (
              <div key={row.label}>
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex min-w-0 items-baseline gap-2.5">
                    <span className="text-[12.5px] text-lunar/82">{row.label}</span>
                    <span className="hidden text-[10.5px] text-lunar/35 sm:inline">{row.sub}</span>
                  </div>
                  <span className="mono shrink-0 text-[11.5px] tabular-nums text-lunar/70">
                    {row.hours.toFixed(1)} h
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-lunar/10">
                  <div
                    className={cn('h-full rounded-full transition-[width] duration-500 ease-out', row.bar)}
                    style={{ width: `${clamp((row.hours / 24) * 100, 0, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-[12px] leading-[1.65] text-lunar/55">{seasonCopy}</p>
          <p className="mt-2 text-[11px] leading-relaxed text-lunar/35">
            Southern Hemisphere seasons are reversed. Real sunrises and sunsets shift a few
            minutes longer with atmospheric refraction, which is ignored here.
          </p>
        </div>

        {/* Deep time chart */}
        <div className="p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="note-label">Axial tilt over deep time</span>
            <span
              className={cn(
                'mono text-[9px] uppercase tracking-[0.14em]',
                moonOn ? 'text-cyan/85' : 'text-violet-300/90',
              )}
            >
              {moonOn ? 'Stabilised · 22.0°–24.6°' : 'Chaotic zone · ≈ 0°–85°'}
            </span>
          </div>

          <div className="mt-4">
            <svg
              viewBox={`0 0 ${CHART.W} ${CHART.H}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label={
                moonOn
                  ? 'Chart: with the Moon, Earth’s axial tilt stays within a narrow band between about 22 and 24.6 degrees over the next 100 million years.'
                  : 'Chart: without the Moon, Earth’s axial tilt wanders chaotically across a wide zone from near 0 to about 85 degrees over the next 100 million years.'
              }
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={moonOn ? '#67E8F9' : '#A78BFA'}
                    stopOpacity="0.22"
                  />
                  <stop
                    offset="100%"
                    stopColor={moonOn ? '#67E8F9' : '#A78BFA'}
                    stopOpacity="0.02"
                  />
                </linearGradient>
              </defs>

              {/* Y grid */}
              {[0, 30, 60, 90].map((deg) => (
                <g key={deg}>
                  <line
                    x1={CHART.left}
                    x2={CHART.right}
                    y1={chartToY(deg)}
                    y2={chartToY(deg)}
                    stroke="rgba(217,226,242,0.09)"
                    strokeWidth="1"
                  />
                  <text
                    x={CHART.left - 6}
                    y={chartToY(deg) + 3}
                    textAnchor="end"
                    fontSize="8"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="rgba(217,226,242,0.4)"
                  >
                    {deg}°
                  </text>
                </g>
              ))}

              {/* X ticks */}
              {[0, 50, 100].map((myr) => (
                <text
                  key={myr}
                  x={chartToX(myr)}
                  y={CHART.bottom + 15}
                  textAnchor={myr === 0 ? 'start' : myr === 100 ? 'end' : 'middle'}
                  fontSize="8"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="rgba(217,226,242,0.4)"
                >
                  {myr === 0 ? 'now' : myr === 100 ? '100 Myr' : '50'}
                </text>
              ))}

              {moonOn ? (
                <>
                  <rect
                    x={CHART.left}
                    y={chartToY(24.6)}
                    width={CHART.right - CHART.left}
                    height={chartToY(22.0) - chartToY(24.6)}
                    fill={`url(#${gradientId})`}
                    stroke="rgba(103,232,249,0.25)"
                    strokeWidth="0.7"
                  />
                  <path
                    d={STABLE_PATH}
                    fill="none"
                    stroke="#67E8F9"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={chartToX(0)}
                    cy={chartToY(23.4)}
                    r="3"
                    fill="#e9fbff"
                    stroke="#67E8F9"
                    strokeWidth="1.2"
                  />
                </>
              ) : (
                <>
                  <rect
                    x={CHART.left}
                    y={chartToY(85)}
                    width={CHART.right - CHART.left}
                    height={chartToY(1.5) - chartToY(85)}
                    fill={`url(#${gradientId})`}
                    stroke="rgba(167,139,250,0.32)"
                    strokeWidth="0.8"
                    strokeDasharray="3 5"
                  />
                  <path
                    d={CHAOS_PATH}
                    fill="none"
                    stroke="#B79CFF"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx={chartToX(0)}
                    cy={chartToY(23.4)}
                    r="3"
                    fill="#efe9ff"
                    stroke="#B79CFF"
                    strokeWidth="1.2"
                  />
                </>
              )}
            </svg>
          </div>

          <p className="mt-3 text-[12px] leading-[1.65] text-lunar/55">
            {moonOn
              ? 'With the Moon, Earth’s tilt oscillates gently between roughly 22° and 24.6° over millions of years — the rhythm behind long-term climate cycles. The Moon’s gravity tugs on Earth’s equatorial bulge and steadies the wobble.'
              : 'Without the Moon, the same simulations show no such guard-rail: Earth’s obliquity could roam a chaotic zone from nearly 0° up to about 85°. Even then, the full swing takes tens of millions of years.'}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-lunar/35">
            Schematic after Laskar, Joutel &amp; Robutel, <em>Nature</em> 361, 615–617 (1993). The
            exact path would depend on Earth’s formation and the rest of the Solar System.
          </p>
        </div>
      </div>
    </SimFrame>
  )
}

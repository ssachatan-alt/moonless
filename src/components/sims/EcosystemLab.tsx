import { useState } from 'react'
import { Fish, Leaf, Moon, ShieldCheck, Sparkles, Waves } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useCanvasScene } from '../../hooks/useCanvasScene'
import { drawMoonPhase } from '../../lib/canvasEarth'
import {
  moonIllumination,
  moonPhaseName,
  springTideStrength,
} from '../../lib/physics'
import { clamp, cn, seededRandom } from '../../lib/utils'
import { Range } from '../ui/Range'
import { SimFrame } from '../ui/SimFrame'
import { Toggle } from '../ui/Toggle'

const TWO_PI = Math.PI * 2

const STARS = (() => {
  const random = seededRandom(7702)
  return Array.from({ length: 130 }, () => ({
    x: random(),
    y: random() * 0.39,
    radius: 0.5 + Math.pow(random(), 2.6) * 1.4,
    alpha: 0.35 + random() * 0.6,
    speed: 0.5 + random() * 1.3,
    phase: random() * Math.PI * 2,
  }))
})()

const PLANKTON = (() => {
  const random = seededRandom(3611)
  return Array.from({ length: 30 }, () => ({
    x: 0.3 + random() * 0.3,
    y: 0.56 + random() * 0.26,
    radius: 0.8 + random() * 1.5,
    phase: random() * Math.PI * 2,
    speed: 0.5 + random() * 1.1,
  }))
})()

const CORAL_COLORS = ['#ff8fbf', '#ffb07a', '#c084fc', '#7dd3fc']

const CORALS = [
  { x: 0.075, y: 0.895, size: 0.15, color: 0, lean: -0.35 },
  { x: 0.155, y: 0.91, size: 0.19, color: 1, lean: 0.12 },
  { x: 0.245, y: 0.895, size: 0.16, color: 2, lean: 0.28 },
  { x: 0.325, y: 0.925, size: 0.11, color: 3, lean: -0.1 },
]

type PhasePreset = { label: string; value: number }

const PHASE_PRESETS: PhasePreset[] = [
  { label: 'New', value: 0 },
  { label: '1st qtr', value: 0.25 },
  { label: 'Full', value: 0.5 },
  { label: 'Last qtr', value: 0.75 },
]

type Confidence = 'well' | 'observed' | 'plausible'

interface Species {
  id: string
  label: string
  x: number
  y: number
  confidence: Confidence
  confidenceLabel: string
  usesMoon: string
  withoutMoon: string
  nuance: string
  sourceLabel: string
  sourceUrl: string
}

const CONFIDENCE_STYLES: Record<Confidence, string> = {
  well: 'border-cyan/30 bg-cyan/[0.07] text-cyan/90',
  observed: 'border-emerald-300/25 bg-emerald-300/[0.06] text-emerald-200/90',
  plausible: 'border-violet-300/30 bg-violet-400/[0.08] text-violet-200/90',
}

const SPECIES: Species[] = [
  {
    id: 'coral',
    label: 'Coral reefs',
    x: 20,
    y: 79,
    confidence: 'well',
    confidenceLabel: 'Cues well documented',
    usesMoon:
      'Many reef-building corals spawn in a single synchronized mass event each year, often at night a few days after a Full Moon. The lunar cycle joins warm water, sunset and chemical signals as a timing cue, and strong spring tides help mix and carry eggs, sperm and larvae.',
    withoutMoon:
      'No lunar phase means no monthly spring-tide calendar and no moonlight cue. Temperature and seasonal light would still start the spawning window, but reefs would likely lose some of the precise synchronization that lets eggs meet sperm and overwhelm predators.',
    nuance:
      'Coral spawning is local and varied — some species spawn on different nights or split spawns across months. The Moon is one cue among several, so the size of the effect on a Moonless Earth is an informed prediction, not a measurement.',
    sourceLabel: 'NOAA — Coral Reef Ecosystems',
    sourceUrl: 'https://www.noaa.gov/education/resource-collections/ocean-coasts/coral-reef-ecosystems',
  },
  {
    id: 'zooplankton',
    label: 'Zooplankton',
    x: 43,
    y: 63,
    confidence: 'plausible',
    confidenceLabel: 'Plausible — uncertain',
    usesMoon:
      'Tiny drifting animals such as krill and copepods rise toward the surface each night to feed, then sink into darker water by day. On brightly moonlit nights, many stay deeper or descend sooner — moonlight helps visual predators find them.',
    withoutMoon:
      'Every night would be dark for the whole month. Surface feeding would be less risky from predators that hunt by sight, so nightly migration driven by sunlight would continue — perhaps deeper and more relaxed — but food webs could still shift in ways that are hard to predict.',
    nuance:
      'This is a daily rhythm controlled mainly by sunlight. Moonlight modifies it for some species, not all, and no one has run an ocean-wide experiment on a Moonless Earth. Treat this as an educated guess about the direction of change.',
    sourceLabel: 'Background: NASA Science — Moonlight',
    sourceUrl: 'https://science.nasa.gov/moon/moonlight/',
  },
  {
    id: 'grunion',
    label: 'Grunion',
    x: 70,
    y: 59,
    confidence: 'well',
    confidenceLabel: 'Life cycle well documented',
    usesMoon:
      'California grunion ride the highest spring tides ashore at night, especially just after Full and New Moon. Females bury eggs in damp sand above the normal waterline; about two weeks later the next spring tides wash the larvae out to sea.',
    withoutMoon:
      'The Moon’s spring tides would vanish, leaving only the Sun’s weaker monthly pull. Beaches would still flood at high tide, but the reliable two-week rhythm that lets grunion spawn above water and time hatching to the next high tide would be disrupted.',
    nuance:
      'Grunion are unusually dependent on lunar-timed tides, which makes them a vivid example — but a narrow one. Most beach-spawning fish use different cues, so their fate says little about ocean life as a whole.',
    sourceLabel: 'NOAA Fisheries — California Grunion',
    sourceUrl: 'https://www.fisheries.noaa.gov/species/california-grunion',
  },
  {
    id: 'turtle',
    label: 'Sea turtle hatchlings',
    x: 82,
    y: 55,
    confidence: 'well',
    confidenceLabel: 'Orientation well studied',
    usesMoon:
      'Loggerhead and green turtle hatchlings dig out at night and crawl toward the sea. They head for the brightest low horizon — over the ocean — while dark dune silhouettes stay behind them. Moonlight helps make that seaward view brighter than the beach.',
    withoutMoon:
      'Natural nights would be darker on every beach. Hatchlings can also use the downward slope of the sand and wave motion, so many would still find the sea. But artificial boardwalk and street lights would stand out even more sharply against a Moonless horizon.',
    nuance:
      'The biggest threat on real beaches today is artificial light, not the Moon. Removing the Moon would make that human light relatively more confusing, but the main conservation fix stays the same: keep beaches dark and shielded.',
    sourceLabel: 'NOAA Fisheries — Sea Turtles',
    sourceUrl: 'https://www.fisheries.noaa.gov/sea-turtles',
  },
  {
    id: 'beetle',
    label: 'Dung beetles',
    x: 93,
    y: 44,
    confidence: 'observed',
    confidenceLabel: 'Observed behaviour',
    usesMoon:
      'Nocturnal dung beetles roll their prizes in a straight line to escape the scrum at the dung pile. On moonlit nights they steer using the Moon; on Moonless nights some can orient by the faint glow of the Milky Way — the first animal shown to use our galaxy as a compass.',
    withoutMoon:
      'The Moon itself would never be available as a compass, but freshly dark skies would make the Milky Way’s band stand out on every clear night. Beetles might lean on it more often; whether that helps or harms whole populations is unknown.',
    nuance:
      'This is a striking, well-tested behaviour in a few species in South Africa. It proves Moonless nights open different navigational options — not that every dung beetle, or every nocturnal animal, depends on the Moon.',
    sourceLabel: 'Dacke et al. 2013 — Current Biology',
    sourceUrl: 'https://doi.org/10.1016/j.cub.2012.12.034',
  },
]

/* ---------------- Canvas painter ---------------- */

function drawCoralBranch(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  angle: number,
  len: number,
  width: number,
  depth: number,
  lean: number,
): void {
  const ex = bx + Math.cos(angle) * len
  const ey = by + Math.sin(angle) * len
  const midX = bx + Math.cos(angle - 0.35) * len * 0.5
  const midY = by + Math.sin(angle - 0.35) * len * 0.5
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(bx, by)
  ctx.quadraticCurveTo(midX, midY, ex, ey)
  ctx.stroke()
  if (depth <= 0) {
    ctx.beginPath()
    ctx.arc(ex, ey, Math.max(1.2, width * 0.72), 0, TWO_PI)
    ctx.fill()
    return
  }
  drawCoralBranch(ctx, ex, ey, angle - 0.42 + lean * 0.16, len * 0.7, width * 0.68, depth - 1, lean)
  drawCoralBranch(ctx, ex, ey, angle + 0.3 + lean * 0.12, len * 0.64, width * 0.66, depth - 1, lean)
  drawCoralBranch(ctx, ex, ey, angle - 0.06 + lean * 0.05, len * 0.78, width * 0.62, depth - 1, lean)
}

function drawEcosystem(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  options: {
    moonOn: boolean
    phase: number
    time: number
    animate: boolean
  },
): void {
  const { moonOn, phase, time, animate } = options
  const t = animate ? time : 0
  const illum = moonOn ? moonIllumination(phase) : 0
  const spring = moonOn ? springTideStrength(phase) : 0
  const tideNorm = moonOn ? 0.32 + 0.68 * spring : 0.24
  const dark = moonOn ? 1 - 0.62 * illum : 1

  const horizon = H * 0.4
  const surfaceY = horizon + (H - horizon) * (0.245 - 0.085 * tideNorm)
  const shoreX = W * 0.655
  const beachTopRight = Math.max(horizon + H * 0.045, surfaceY - H * 0.095)
  const beachY = (x: number) => {
    const f = clamp((x - shoreX) / Math.max(1, W - shoreX), 0, 1)
    return surfaceY + 11 + (beachTopRight - surfaceY - 11) * f
  }

  /* Sky */
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, '#02040b')
  sky.addColorStop(0.55, '#060d22')
  sky.addColorStop(1, '#0a1836')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, horizon + 1)

  /* Milky Way */
  if (dark > 0.25) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = (dark - 0.2) * 0.5
    ctx.translate(W * 0.52, H * 0.16)
    ctx.rotate(-0.36)
    const band = ctx.createLinearGradient(0, -H * 0.09, 0, H * 0.09)
    band.addColorStop(0, 'rgba(90, 110, 210, 0)')
    band.addColorStop(0.45, 'rgba(160, 160, 255, 0.2)')
    band.addColorStop(0.55, 'rgba(110, 130, 230, 0.18)')
    band.addColorStop(1, 'rgba(80, 100, 200, 0)')
    ctx.fillStyle = band
    ctx.fillRect(-W * 0.75, -H * 0.09, W * 1.5, H * 0.18)
    ctx.restore()
  }

  /* Stars */
  for (const star of STARS) {
    const twinkle = animate ? 0.72 + 0.28 * Math.sin(t * star.speed + star.phase) : 0.9
    const alpha = star.alpha * (0.22 + 0.78 * dark) * twinkle
    if (alpha < 0.03) continue
    ctx.globalAlpha = alpha
    ctx.fillStyle = '#dbe7ff'
    ctx.beginPath()
    ctx.arc(star.x * W, star.y * H, star.radius, 0, TWO_PI)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  /* Moon */
  const mx = W * 0.2
  const my = H * 0.155
  const moonR = clamp(Math.min(W, H) * 0.045, 12, 26)
  if (moonOn) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const reach = moonR * (5 + illum * 5)
    const glow = ctx.createRadialGradient(mx, my, moonR * 0.4, mx, my, reach)
    glow.addColorStop(0, `rgba(180, 208, 255, ${0.1 + 0.28 * illum})`)
    glow.addColorStop(0.45, `rgba(120, 160, 255, ${0.05 + 0.09 * illum})`)
    glow.addColorStop(1, 'rgba(80, 120, 255, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(mx, my, reach, 0, TWO_PI)
    ctx.fill()
    ctx.restore()

    drawMoonPhase(ctx, mx, my, moonR, {
      phase,
      brightness: 0.65 + 0.35 * illum,
      glow: 0.25 + 0.35 * illum,
    })
    if (illum < 0.05) {
      ctx.save()
      ctx.strokeStyle = 'rgba(217, 226, 242, 0.4)'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 4])
      ctx.beginPath()
      ctx.arc(mx, my, moonR + 3.5, 0, TWO_PI)
      ctx.stroke()
      ctx.restore()
    }
  }

  /* Distant ocean band */
  const distant = ctx.createLinearGradient(0, horizon, 0, surfaceY + 8)
  distant.addColorStop(0, '#10264d')
  distant.addColorStop(0.55, '#0a1a3a')
  distant.addColorStop(1, '#07142c')
  ctx.fillStyle = distant
  ctx.fillRect(0, horizon, W, surfaceY - horizon + 4)

  /* Moon glade on distant water */
  if (moonOn && illum > 0.08) {
    const glade = ctx.createRadialGradient(mx, horizon + 6, 2, mx, horizon + 6, W * 0.18)
    glade.addColorStop(0, `rgba(170, 200, 255, ${0.26 * illum})`)
    glade.addColorStop(1, 'rgba(120, 160, 255, 0)')
    ctx.fillStyle = glade
    ctx.fillRect(0, horizon, W * 0.55, surfaceY - horizon + 4)

    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 9; i += 1) {
      const f = i / 8
      const y = horizon + 4 + f * (surfaceY - horizon - 2)
      const wobble = animate ? Math.sin(t * 1.1 + i * 1.9) * (2 + f * 6) : 0
      ctx.fillStyle = `rgba(205, 225, 255, ${(0.32 - f * 0.18) * illum})`
      ctx.beginPath()
      ctx.ellipse(mx + wobble, y, 4 + f * 20, 0.9, 0, 0, TWO_PI)
      ctx.fill()
    }
    ctx.restore()
  }

  /* Underwater volume */
  const water = ctx.createLinearGradient(0, surfaceY, 0, H)
  water.addColorStop(0, '#123266')
  water.addColorStop(0.3, '#0a2350')
  water.addColorStop(1, '#030b1c')
  ctx.fillStyle = water
  ctx.fillRect(0, surfaceY, W, H - surfaceY)

  // Light shafts
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 4; i += 1) {
    const x = W * (0.08 + i * 0.12)
    const shift = animate ? Math.sin(t * 0.25 + i * 1.4) * 12 : 0
    const shaft = ctx.createLinearGradient(x, surfaceY, x + 50, H * 0.86)
    shaft.addColorStop(0, `rgba(120, 190, 255, ${0.1 + 0.06 * illum})`)
    shaft.addColorStop(1, 'rgba(80, 150, 255, 0)')
    ctx.fillStyle = shaft
    ctx.beginPath()
    ctx.moveTo(x, surfaceY)
    ctx.lineTo(x + 24, surfaceY)
    ctx.lineTo(x + 120 + shift, H * 0.88)
    ctx.lineTo(x + 40 + shift, H * 0.88)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  /* Zooplankton — migrators near the surface at night */
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const plank of PLANKTON) {
    const drift = animate ? Math.sin(t * plank.speed + plank.phase) : 0
    const px = plank.x * W + drift * 9
    const py = plank.y * H + (animate ? Math.cos(t * plank.speed * 0.7 + plank.phase) : 0) * 5
    const pulse = animate ? 0.55 + 0.45 * Math.sin(t * plank.speed * 1.6 + plank.phase) : 0.7
    const alpha = (0.25 + 0.5 * (moonOn ? 0.5 + 0.5 * illum : 0.7)) * pulse
    ctx.fillStyle = `rgba(120, 235, 255, ${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.arc(px, py, plank.radius, 0, TWO_PI)
    ctx.fill()
  }
  ctx.restore()

  /* Coral branches */
  ctx.save()
  ctx.lineCap = 'round'
  CORALS.forEach((coral, index) => {
    const color = CORAL_COLORS[coral.color]
    const bx = coral.x * W
    const by = coral.y * H
    const size = coral.size * H
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 6 + 4 * illum
    ctx.globalAlpha = 0.82
    // trunk
    ctx.lineWidth = Math.max(3, size * 0.11)
    ctx.beginPath()
    ctx.moveTo(bx, by)
    ctx.lineTo(bx + coral.lean * size * 0.15, by - size * 0.28)
    ctx.stroke()
    drawCoralBranch(
      ctx,
      bx + coral.lean * size * 0.15,
      by - size * 0.28,
      -Math.PI / 2 + coral.lean * 0.4,
      size * 0.32,
      Math.max(2.2, size * 0.085),
      2 + (index % 2),
      coral.lean,
    )
  })
  ctx.restore()

  /* Coral spawn slick on spring-tide nights */
  if (moonOn && spring > 0.78) {
    const strength = (spring - 0.78) / 0.22
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 22; i += 1) {
      const base = CORALS[i % CORALS.length]
      const rise = ((i * 0.137 + (animate ? t * 0.045 : 0.3)) % 1) * 1.1
      const px = base.x * W + Math.sin(i * 2.3 + (animate ? t * 0.3 : 0)) * 16
      const py = base.y * H - base.size * H * 0.45 - rise * H * 0.2
      const alpha = Math.sin(Math.min(rise, 1) * Math.PI) * 0.85 * strength
      if (alpha < 0.03) continue
      ctx.fillStyle = `rgba(255, 196, 222, ${alpha.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(px, py, 1.6 + (i % 3) * 0.6, 0, TWO_PI)
      ctx.fill()
    }
    // pink slick on the surface
    ctx.fillStyle = `rgba(255, 175, 210, ${0.14 * strength})`
    ctx.beginPath()
    ctx.ellipse(shoreX * 0.72, surfaceY + 3, W * 0.14, 3.2, 0, 0, TWO_PI)
    ctx.fill()
    ctx.restore()
  }

  /* Seabed */
  const seabed = ctx.createLinearGradient(0, H * 0.82, 0, H)
  seabed.addColorStop(0, '#0b1e3a')
  seabed.addColorStop(1, '#040b18')
  ctx.fillStyle = seabed
  ctx.beginPath()
  ctx.moveTo(0, H)
  ctx.lineTo(0, H * 0.9)
  ctx.quadraticCurveTo(W * 0.12, H * 0.83, W * 0.25, H * 0.865)
  ctx.quadraticCurveTo(W * 0.42, H * 0.9, W * 0.52, H * 0.905)
  ctx.quadraticCurveTo(W * 0.62, H * 0.92, shoreX + 6, H * 0.965)
  ctx.lineTo(shoreX + 20, H)
  ctx.closePath()
  ctx.fill()

  /* Beach */
  const sandTop = ctx.createLinearGradient(0, beachTopRight, 0, H)
  const sandLight = 0.2 + 0.8 * illum
  const r = (v: number) => Math.round(v)
  sandTop.addColorStop(0, `rgb(${r(18 + 42 * sandLight)}, ${r(28 + 52 * sandLight)}, ${r(48 + 68 * sandLight)})`)
  sandTop.addColorStop(1, `rgb(${r(8 + 20 * sandLight)}, ${r(12 + 26 * sandLight)}, ${r(22 + 36 * sandLight)})`)
  ctx.fillStyle = sandTop
  ctx.beginPath()
  ctx.moveTo(shoreX, surfaceY + 14)
  ctx.quadraticCurveTo(shoreX + W * 0.02, surfaceY + 4, shoreX + W * 0.06, beachY(shoreX + W * 0.06))
  ctx.lineTo(W, beachTopRight)
  ctx.lineTo(W, H)
  ctx.lineTo(shoreX + W * 0.01, H)
  ctx.quadraticCurveTo(shoreX - 4, (surfaceY + H) / 2 + 10, shoreX, surfaceY + 14)
  ctx.closePath()
  ctx.fill()

  // Wet sand band
  ctx.save()
  ctx.strokeStyle = `rgba(150, 196, 255, ${0.14 + 0.16 * illum})`
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(shoreX + 2, surfaceY + 16)
  ctx.quadraticCurveTo(shoreX + W * 0.02, surfaceY + 6, shoreX + W * 0.06, beachY(shoreX + W * 0.06) + 2)
  ctx.lineTo(W, beachTopRight + 3)
  ctx.stroke()
  ctx.restore()

  /* Surface waves */
  ctx.save()
  ctx.strokeStyle = `rgba(165, 215, 255, ${0.28 + 0.32 * illum})`
  ctx.lineWidth = 1.4
  ctx.beginPath()
  const waveEnd = shoreX + W * 0.015
  for (let x = 0; x <= waveEnd; x += 8) {
    const y = surfaceY + (animate ? Math.sin(x * 0.045 + t * 0.9) * 2.2 : 0)
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  // foam lines near shore
  ctx.strokeStyle = `rgba(220, 238, 255, ${0.25 + 0.3 * illum})`
  ctx.lineWidth = 1
  for (let i = 0; i < 3; i += 1) {
    const off = i * 7 + (animate ? Math.sin(t * 0.8 + i) * 3 : 0)
    ctx.beginPath()
    ctx.moveTo(shoreX - 54 - i * 20, surfaceY + 5 + off)
    ctx.quadraticCurveTo(shoreX - 24, surfaceY + 2 + off, shoreX - 4, surfaceY + 9 + off * 0.5)
    ctx.stroke()
  }
  ctx.restore()

  /* Grunion riding the high tide */
  const grunionVisible = moonOn && spring > 0.8
  const grunionCount = grunionVisible ? 6 : spring > 0.35 ? 2 : 0
  if (grunionCount > 0) {
    ctx.save()
    ctx.globalAlpha = grunionVisible ? 0.95 : 0.38
    for (let i = 0; i < grunionCount; i += 1) {
      const gx = W * (0.688 + i * 0.013) + (animate ? Math.sin(t * 2.2 + i * 1.7) * 5 : 0)
      const gy = beachY(gx) + 9 + (i % 3) * 4
      const wiggle = animate ? Math.sin(t * 5 + i * 2.1) * 0.35 : 0.2
      ctx.save()
      ctx.translate(gx, gy)
      ctx.rotate(-0.35 + wiggle)
      const silver = ctx.createLinearGradient(-9, 0, 9, 0)
      silver.addColorStop(0, '#9fb7d8')
      silver.addColorStop(0.5, '#f2f7ff')
      silver.addColorStop(1, '#7f9bc4')
      ctx.fillStyle = silver
      ctx.beginPath()
      ctx.ellipse(0, 0, 8.5, 2.6, 0, 0, TWO_PI)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-7.5, 0)
      ctx.lineTo(-13.5, -3.2)
      ctx.lineTo(-12.5, 0)
      ctx.lineTo(-13.5, 3.2)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(8, 14, 26, 0.85)'
      ctx.beginPath()
      ctx.arc(5.4, -0.6, 0.9, 0, TWO_PI)
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  /* Sea turtle hatchlings */
  const nestX = W * 0.865
  const nestY = beachY(nestX) + 4
  ctx.save()
  ctx.strokeStyle = `rgba(210, 228, 255, ${0.16 + 0.12 * illum})`
  ctx.lineWidth = 1
  ctx.setLineDash([2, 5])
  ctx.beginPath()
  ctx.moveTo(nestX, nestY)
  ctx.lineTo(shoreX + 18, surfaceY + 20)
  ctx.stroke()
  ctx.restore()

  for (let i = 0; i < 4; i += 1) {
    const progress = animate ? (t * 0.045 + i * 0.25) % 1 : 0.2 + i * 0.2
    const hx = nestX + (shoreX + 22 - nestX) * progress
    const hy = nestY + (surfaceY + 18 - nestY) * progress
    const crawl = animate ? Math.sin(t * 4.2 + i * 1.3) * 0.5 : 0
    // tiny tracks
    ctx.save()
    ctx.strokeStyle = `rgba(12, 20, 36, ${0.35 + 0.2 * illum})`
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(nestX, nestY)
    ctx.lineTo(hx, hy + crawl)
    ctx.stroke()
    ctx.fillStyle = `rgb(${10 + 18 * illum}, ${16 + 24 * illum}, ${28 + 38 * illum})`
    ctx.beginPath()
    ctx.arc(hx, hy + crawl, 3.2, 0, TWO_PI)
    ctx.fill()
    const flip = animate ? Math.sin(t * 5 + i * 2) * 0.5 : 0.3
    ctx.strokeStyle = ctx.fillStyle
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(hx + 2, hy + crawl)
    ctx.lineTo(hx + 5.5, hy + crawl - 3 - flip)
    ctx.moveTo(hx - 2, hy + crawl)
    ctx.lineTo(hx - 5, hy + crawl + 3 + flip)
    ctx.stroke()
    ctx.restore()
  }

  /* Dune grass + dung beetle */
  ctx.save()
  ctx.strokeStyle = `rgba(${Math.round(28 + 26 * illum)}, ${Math.round(58 + 44 * illum)}, ${Math.round(68 + 50 * illum)}, 0.85)`
  ctx.lineCap = 'round'
  for (let i = 0; i < 16; i += 1) {
    const gx = W * (0.895 + (i % 8) * 0.014)
    const baseY = beachY(gx) - (i > 7 ? 4 : 0)
    const sway = animate ? Math.sin(t * 0.9 + i * 0.7) * 4 : 0
    const hgt = 16 + (i % 4) * 5
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(gx, baseY + 6)
    ctx.quadraticCurveTo(gx + 2 + sway * 0.4, baseY - hgt * 0.5, gx + 5 + sway, baseY - hgt)
    ctx.stroke()
  }
  ctx.restore()

  // beetle rolling a pearl of dung across the dune
  const beetleX = W * (0.9 + (animate ? Math.sin(t * 0.12) * 0.012 : 0))
  const beetleY = beachY(beetleX) + 6
  ctx.save()
  ctx.fillStyle = 'rgba(228, 236, 252, 0.55)'
  ctx.beginPath()
  ctx.arc(beetleX + 6.5, beetleY + 4, 3.4, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = `rgb(${6 + 8 * illum}, ${8 + 10 * illum}, ${14 + 16 * illum})`
  ctx.beginPath()
  ctx.ellipse(beetleX, beetleY, 4.2, 3, -0.2, 0, TWO_PI)
  ctx.fill()
  ctx.restore()
}

/* ---------------- Component ---------------- */

export function EcosystemLab() {
  const { reduceMotion, moonPresent } = useApp()
  const [moonOn, setMoonOn] = useState(moonPresent)
  const [phase, setPhase] = useState(0.52)
  const [selectedId, setSelectedId] = useState('coral')

  const illum = moonOn ? moonIllumination(phase) : 0
  const spring = moonOn ? springTideStrength(phase) : 0
  const phaseLabel = moonPhaseName(phase)
  const selected = SPECIES.find((item) => item.id === selectedId) ?? SPECIES[0]

  const canvasRef = useCanvasScene((ctx, width, height, time) => {
    drawEcosystem(ctx, width, height, {
      moonOn,
      phase,
      time,
      animate: !reduceMotion,
    })
  })

  const tideState = !moonOn
    ? 'Solar-only tides — weaker, with no lunar monthly rhythm.'
    : spring > 0.8
      ? 'Spring tide — strongest tides of the month, near New or Full Moon.'
      : spring > 0.45
        ? 'Between spring and neap — the tidal cue is fading or building.'
        : 'Neap tide — the weakest tides of the month, at quarter Moon.'

  const handlePhasePreset = (value: number) => {
    setMoonOn(true)
    setPhase(value)
  }

  return (
    <SimFrame
      label="Moonlit ecosystem explorer"
      footnote="Qualitative, species-level illustration · artwork stylised and exaggerated · “if the Moon were gone” outcomes are scientific inferences from present-day behaviour, not observations of a Moonless Earth."
    >
      <div className="grid lg:grid-cols-[1.34fr_0.66fr]">
        {/* Scene */}
        <div className="border-b border-lunar/10 lg:border-b-0 lg:border-r">
          <div className="sim-canvas-wrap relative min-h-[430px] overflow-hidden bg-[#02040a] sm:min-h-[500px] lg:min-h-[560px]">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`Illustrated cross-section of a coast at night. ${
                moonOn
                  ? `The ${phaseLabel} Moon hangs over the sea, lighting the scene.`
                  : 'There is no Moon, and the night is dark except for stars and the Milky Way.'
              } ${
                moonOn && spring > 0.8
                  ? 'Coral spawn is rising and grunion are spawning on the wet sand at this spring tide.'
                  : moonOn
                    ? 'Coral spawn and grunion are only active around the strongest spring tides.'
                    : 'Without the Moon, the spring-tide spawning cues are absent.'
              }`}
              className="absolute inset-0 h-full w-full"
            />

            {/* Top overlays */}
            <div className="pointer-events-none absolute inset-x-3 top-3 z-[5] flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
              <span className="mono rounded-full border border-lunar/12 bg-space/60 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-lunar/55 backdrop-blur-sm">
                Stylised cross-section
              </span>
              <span
                className={cn(
                  'mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] backdrop-blur-sm',
                  moonOn
                    ? 'border-cyan/25 bg-cyan/[0.07] text-cyan/90'
                    : 'border-violet-300/30 bg-violet-400/[0.1] text-violet-200/90',
                )}
              >
                {moonOn ? (
                  <Moon size={10} strokeWidth={1.8} />
                ) : (
                  <Sparkles size={10} strokeWidth={1.8} />
                )}
                {moonOn ? `${phaseLabel} · ${Math.round(illum * 100)}% lit` : 'Moonless night'}
              </span>
            </div>

            {/* Species hotspots */}
            <div className="absolute inset-0 z-10">
              {SPECIES.map((species, index) => {
                const active = species.id === selectedId
                return (
                  <button
                    key={species.id}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${index + 1}. ${species.label}${active ? ' — selected' : ''}`}
                    title={species.label}
                    onClick={() => setSelectedId(species.id)}
                    className={cn(
                      'absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-all duration-300 ease-cinematic sm:h-9 sm:w-9',
                      active
                        ? 'scale-110 border-cyan bg-cyan text-space shadow-[0_0_0_5px_rgba(103,232,249,0.16),0_0_26px_rgba(103,232,249,0.6)]'
                        : 'border-white/40 bg-space/65 text-lunar/85 shadow-[0_4px_18px_rgba(0,0,0,0.5)] backdrop-blur-sm hover:scale-110 hover:border-cyan hover:text-cyan',
                    )}
                    style={{ left: `${species.x}%`, top: `${species.y}%` }}
                  >
                    <span className="mono text-[10px] leading-none">{index + 1}</span>
                    {active && (
                      <span
                        className="pointer-events-none absolute inset-0 animate-pulse-ring rounded-full border border-cyan/70"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Legend */}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[5] flex flex-wrap items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4">
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-lg border border-lunar/10 bg-space/60 px-2.5 py-1.5 backdrop-blur-sm">
                <span className="inline-flex items-center gap-1.5 text-[10px] text-lunar/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ff8fbf] shadow-[0_0_8px_#ff8fbf]" />
                  Coral
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] text-lunar/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7deeff] shadow-[0_0_8px_#7deeff]" />
                  Zooplankton
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] text-lunar/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#e8eefc]" />
                  Grunion
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] text-lunar/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-lunar/50" />
                  Hatchlings
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] text-lunar/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#f4c97a]" />
                  Dung beetle
                </span>
              </div>
              <span className="mono hidden rounded-full border border-lunar/12 bg-space/60 px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] text-lunar/50 backdrop-blur-sm sm:inline">
                Tap a numbered marker
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-5 p-5 md:p-6">
          <Toggle
            checked={moonOn}
            onChange={setMoonOn}
            label="Moon present"
            description="Switch it off to strip the coast of lunar light and lunar spring tides."
          />

          <div className="h-px bg-lunar/10" aria-hidden="true" />

          <Range
            label="Lunar phase"
            value={phase}
            min={0}
            max={1}
            step={0.004}
            accent="#A78BFA"
            onChange={setPhase}
            display={moonOn ? `${phaseLabel} · ${Math.round(illum * 100)}% lit` : 'No Moon'}
            minLabel="New Moon"
            maxLabel="New Moon"
            disabled={!moonOn}
            hint="Drag through a lunar month. Watch the coral spawn and grunion appear around New and Full Moon, when spring tides peak."
            valueText={moonOn ? `${phaseLabel}, ${Math.round(illum * 100)} percent illuminated` : 'The Moon is removed'}
          />

          <div>
            <span className="note-label mb-2">Jump to a phase</span>
            <div className="flex flex-wrap gap-2">
              {PHASE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="chip"
                  aria-pressed={moonOn && Math.abs(phase - preset.value) < 0.01}
                  onClick={() => handlePhasePreset(preset.value)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-lunar/10 pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11.5px] text-lunar/50">Tide-raising pull</span>
              <span className="mono text-[11px] text-cyan/90">
                {moonOn ? `${Math.round(spring * 100)}% of peak` : 'Solar only'}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-lunar/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-earth via-cyan to-lunar transition-[width] duration-300"
                style={{ width: `${moonOn ? clamp(spring * 100, 4, 100) : 24}%` }}
                aria-hidden="true"
              />
            </div>
            <div className="mono mt-1.5 flex justify-between text-[9px] uppercase tracking-[0.12em] text-lunar/32">
              <span>Neap</span>
              <span>Spring</span>
            </div>
            <p className="mt-3 text-[12px] leading-[1.65] text-lunar/58">{tideState}</p>
          </div>

          <p className="text-[11px] leading-relaxed text-lunar/38">
            Tap any numbered marker in the scene to inspect that creature’s relationship with the
            Moon.
          </p>
        </div>
      </div>

      {/* Species dossier */}
      <div className="border-t border-lunar/10 p-5 md:p-7 lg:p-8">
        <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3">
          <div className="min-w-0">
            <span className="note-label mb-2">Field notes · 0{SPECIES.findIndex((s) => s.id === selected.id) + 1} of 05</span>
            <h3 className="font-display text-[clamp(1.7rem,3vw,2.35rem)] font-light leading-tight tracking-[-0.025em] text-lunar">
              {selected.label}
            </h3>
          </div>
          <span
            className={cn(
              'mono inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[9px] uppercase tracking-[0.14em]',
              CONFIDENCE_STYLES[selected.confidence],
            )}
          >
            <ShieldCheck size={11} strokeWidth={1.8} aria-hidden="true" />
            {selected.confidenceLabel}
          </span>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3 md:gap-7">
          <div className="border-l-2 border-cyan/55 pl-4">
            <div className="flex items-center gap-2">
              <Moon size={13} strokeWidth={1.7} className="text-cyan/85" aria-hidden="true" />
              <h4 className="mono text-[9.5px] uppercase tracking-[0.16em] text-cyan/85">
                How it uses the Moon
              </h4>
            </div>
            <p className="mt-2.5 text-[13px] leading-[1.72] text-lunar/68">{selected.usesMoon}</p>
          </div>
          <div className="border-l-2 border-violet-300/50 pl-4">
            <div className="flex items-center gap-2">
              <Waves size={13} strokeWidth={1.7} className="text-violet-200/80" aria-hidden="true" />
              <h4 className="mono text-[9.5px] uppercase tracking-[0.16em] text-violet-200/80">
                If the Moon were gone
              </h4>
            </div>
            <p className="mt-2.5 text-[13px] leading-[1.72] text-lunar/68">{selected.withoutMoon}</p>
          </div>
          <div className="border-l-2 border-lunar/20 pl-4">
            <div className="flex items-center gap-2">
              <Leaf size={13} strokeWidth={1.7} className="text-lunar/55" aria-hidden="true" />
              <h4 className="mono text-[9.5px] uppercase tracking-[0.16em] text-lunar/55">
                Why it’s complicated
              </h4>
            </div>
            <p className="mt-2.5 text-[13px] leading-[1.72] text-lunar/60">{selected.nuance}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-t border-lunar/10 pt-4">
          <a
            href={selected.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="link-underline mono text-[10px] uppercase tracking-[0.12em] text-lunar/50"
          >
            <Fish size={12} strokeWidth={1.7} aria-hidden="true" />
            Source · {selected.sourceLabel}
          </a>
          <div className="flex gap-2">
            <button
              type="button"
              className="chip"
              onClick={() => {
                const index = SPECIES.findIndex((s) => s.id === selected.id)
                setSelectedId(SPECIES[(index - 1 + SPECIES.length) % SPECIES.length].id)
              }}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                const index = SPECIES.findIndex((s) => s.id === selected.id)
                setSelectedId(SPECIES[(index + 1) % SPECIES.length].id)
              }}
            >
              Next →
            </button>
          </div>
        </div>
      </div>
    </SimFrame>
  )
}

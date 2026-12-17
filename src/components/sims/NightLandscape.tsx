import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronsLeftRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useCanvasScene } from '../../hooks/useCanvasScene'
import { drawMoonPhase } from '../../lib/canvasEarth'
import { clamp, seededRandom, smoothstep } from '../../lib/utils'
import { Range } from '../ui/Range'
import { SimFrame } from '../ui/SimFrame'

type RGB = readonly [number, number, number]

const TWO_PI = Math.PI * 2

function mix(a: RGB, b: RGB, t: number): string {
  const k = clamp(t, 0, 1)
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)}, ${Math.round(
    a[1] + (b[1] - a[1]) * k,
  )}, ${Math.round(a[2] + (b[2] - a[2]) * k)})`
}

/* ---------------- Precomputed scenery ---------------- */

const STAR_COLORS = ['#ffffff', '#dfe9ff', '#fff2dd', '#c9dcff', '#ffe7c4']

const STARS = (() => {
  const random = seededRandom(8021)
  return Array.from({ length: 480 }, () => {
    const mag = Math.pow(random(), 1.5)
    return {
      x: random(),
      y: Math.pow(random(), 1.12) * 0.66,
      size: 0.55 + mag * 1.75,
      alpha: 0.38 + mag * 0.62,
      mag,
      color: STAR_COLORS[Math.floor(random() * STAR_COLORS.length)],
      speed: 0.5 + random() * 1.5,
      phase: random() * Math.PI * 2,
    }
  })
})()

const MILKY_STARS = (() => {
  const random = seededRandom(519)
  const list: Array<{ x: number; y: number; size: number; alpha: number; speed: number; phase: number }> = []
  let guard = 0
  while (list.length < 320 && guard < 2000) {
    guard += 1
    const u = random() * 1.04 - 0.02
    const bx = u
    const by = 0.54 - 0.6 * u
    const offset = ((random() + random() + random() + random() - 2) / 2) * 0.17
    const x = bx + 0.5 * offset
    const y = by + 0.86 * offset
    if (x < -0.02 || x > 1.02 || y < -0.02 || y > 0.64) continue
    const mag = Math.pow(random(), 2.1)
    list.push({
      x,
      y,
      size: 0.5 + mag * 1.3,
      alpha: 0.3 + mag * 0.65,
      speed: 0.4 + random() * 1.2,
      phase: random() * Math.PI * 2,
    })
  }
  return list
})()

function makeRidge(seed: number, octaves: number): number[] {
  const random = seededRandom(seed)
  const layers = Array.from({ length: octaves }, (_, index) => ({
    freq: (index + 1) * 1.55 + random() * 0.9,
    phase: random() * Math.PI * 2,
    amp: 1 / (index + 1),
  }))
  const points: number[] = []
  for (let i = 0; i <= 72; i += 1) {
    const x = i / 72
    let value = 0
    let norm = 0
    for (const layer of layers) {
      value += Math.sin(x * Math.PI * layer.freq + layer.phase) * layer.amp
      norm += layer.amp
    }
    const n = 0.5 + 0.5 * (value / norm)
    points.push(clamp(0.12 + 0.88 * Math.pow(n, 1.25), 0.05, 1))
  }
  return points
}

const RIDGE_FAR = makeRidge(311, 4)
const RIDGE_NEAR = makeRidge(907, 3)

const RIPPLES = (() => {
  const random = seededRandom(2207)
  return Array.from({ length: 22 }, () => ({
    x: random() * 0.86,
    y: 0.06 + random() * 0.84,
    width: 0.06 + random() * 0.22,
    alpha: 0.25 + random() * 0.6,
    phase: random() * Math.PI * 2,
  }))
})()

const PINES = (() => {
  const random = seededRandom(4711)
  const trees: Array<{ x: number; h: number; spread: number; lean: number }> = []
  for (let i = 0; i < 4; i += 1) {
    trees.push({
      x: 0.006 + i * 0.048 + random() * 0.018,
      h: 0.2 + random() * 0.15 + (i < 2 ? 0.04 : 0),
      spread: 0.16 + random() * 0.06,
      lean: (random() - 0.5) * 0.04,
    })
  }
  for (let i = 0; i < 5; i += 1) {
    trees.push({
      x: 0.792 + i * 0.043 + random() * 0.016,
      h: 0.18 + random() * 0.16 + (i > 2 ? 0.04 : 0),
      spread: 0.16 + random() * 0.06,
      lean: (random() - 0.5) * 0.04,
    })
  }
  return trees
})()

const FIREFLIES = (() => {
  const random = seededRandom(177)
  return Array.from({ length: 12 }, (_, index) => ({
    x: index % 2 === 0 ? 0.05 + random() * 0.26 : 0.68 + random() * 0.26,
    y: 0.79 + random() * 0.16,
    phase: random() * Math.PI * 2,
    speed: 0.5 + random() * 0.9,
    drift: 0.008 + random() * 0.02,
  }))
})()

/* ---------------- Scene painter ---------------- */

function drawNightScene(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  level: number,
  time: number,
  animate: boolean,
): void {
  const t = animate ? time : 0
  const horizon = H * 0.6
  const dark = Math.pow(1 - level, 1.5)
  const mx = W * 0.33
  const my = H * 0.215
  const moonR = Math.max(14, Math.min(W, H) * 0.047)

  /* Sky */
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, mix([2, 4, 10], [7, 14, 36], level))
  sky.addColorStop(0.62, mix([4, 8, 18], [13, 26, 58], level))
  sky.addColorStop(1, mix([8, 14, 32], [28, 50, 104], level))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, horizon + 1)

  /* Milky Way band (soft glow + dense faint stars) */
  if (dark > 0.015) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.translate(W * 0.5, H * 0.275)
    ctx.rotate(Math.atan2(-0.6 * H, W))
    const band = ctx.createLinearGradient(0, -H * 0.22, 0, H * 0.22)
    band.addColorStop(0, 'rgba(90, 110, 210, 0)')
    band.addColorStop(0.34, 'rgba(108, 128, 226, 0.11)')
    band.addColorStop(0.47, 'rgba(190, 178, 255, 0.2)')
    band.addColorStop(0.52, 'rgba(120, 140, 224, 0.16)')
    band.addColorStop(0.68, 'rgba(86, 104, 196, 0.08)')
    band.addColorStop(1, 'rgba(80, 100, 200, 0)')
    ctx.globalAlpha = dark * 0.95
    ctx.fillStyle = band
    const length = Math.hypot(W, H) * 1.15
    ctx.fillRect(-length / 2, -H * 0.22, length, H * 0.44)
    ctx.restore()
  }

  /* Stars */
  const threshold = 0.86 * level
  for (const star of STARS) {
    const px = star.x * W
    const py = star.y * H
    if (py > horizon - 3) continue
    const visibility = smoothstep(threshold - 0.04, threshold + 0.14, star.mag)
    if (visibility <= 0.01) continue
    const twinkle = animate ? 0.72 + 0.28 * Math.sin(t * star.speed + star.phase) : 0.9
    const alpha = star.alpha * visibility * twinkle * (1 - 0.22 * level)
    if (alpha < 0.02) continue
    ctx.globalAlpha = alpha
    ctx.fillStyle = star.color
    if (star.size < 1.15) {
      ctx.fillRect(px, py, star.size, star.size)
    } else {
      ctx.beginPath()
      ctx.arc(px, py, star.size * 0.55, 0, TWO_PI)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1

  if (dark > 0.03) {
    ctx.fillStyle = '#dde6ff'
    for (const star of MILKY_STARS) {
      const alpha =
        star.alpha * dark * (animate ? 0.74 + 0.26 * Math.sin(t * star.speed + star.phase) : 0.9)
      if (alpha < 0.02) continue
      ctx.globalAlpha = alpha
      ctx.fillRect(star.x * W, star.y * H, star.size, star.size)
    }
    ctx.globalAlpha = 1
  }

  /* Moon and lunar glow */
  if (level > 0.015) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const reach = moonR * 9
    const glow = ctx.createRadialGradient(mx, my, moonR * 0.6, mx, my, reach)
    glow.addColorStop(0, `rgba(190, 214, 255, ${0.36 * level})`)
    glow.addColorStop(0.3, `rgba(140, 175, 255, ${0.13 * level})`)
    glow.addColorStop(1, 'rgba(90, 130, 255, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(mx, my, reach, 0, TWO_PI)
    ctx.fill()
    ctx.restore()

    drawMoonPhase(ctx, mx, my, moonR, {
      phase: 0.5,
      brightness: 0.6 + 0.4 * level,
      glow: 0.55 * level,
    })
  }

  /* Lake */
  const lake = ctx.createLinearGradient(0, horizon, 0, H)
  lake.addColorStop(0, mix([6, 11, 26], [26, 46, 96], level))
  lake.addColorStop(0.35, mix([4, 7, 18], [14, 27, 60], level))
  lake.addColorStop(1, mix([1, 2, 6], [4, 7, 18], level))
  ctx.fillStyle = lake
  ctx.fillRect(0, horizon, W, H - horizon)

  // Gentle horizontal ripples
  ctx.lineWidth = 0.8
  for (const ripple of RIPPLES) {
    const y = horizon + ripple.y * (H - horizon)
    const x = ripple.x * W + (animate ? Math.sin(t * 0.35 + ripple.phase) * 10 : 0)
    const alpha = ripple.alpha * (0.1 + 0.2 * level)
    ctx.strokeStyle = `rgba(186, 212, 255, ${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + ripple.width * W, y)
    ctx.stroke()
  }

  // Reflected stars
  ctx.fillStyle = '#d5e3ff'
  for (let i = 0; i < STARS.length; i += 5) {
    const star = STARS[i]
    if (star.mag < 0.4) continue
    const sourceY = star.y * H
    if (sourceY > horizon - 24) continue
    const reflectY = horizon + (horizon - sourceY) * 0.52
    if (reflectY > H - 8) continue
    const alpha = (1 - level * 0.86) * star.alpha * 0.5
    if (alpha < 0.02) continue
    ctx.globalAlpha = alpha
    const wobble = animate ? Math.sin(t * 0.7 + star.phase) * 1.8 : 0
    ctx.fillRect(star.x * W + wobble, reflectY, star.size, star.size)
  }
  ctx.globalAlpha = 1

  // Shimmering moon path on the water
  if (level > 0.02) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const depth = H - horizon
    const glints = 30
    for (let i = 0; i < glints; i += 1) {
      const f = i / (glints - 1)
      const y = horizon + 7 + Math.pow(f, 1.12) * (depth - 26)
      const wobble = Math.sin(i * 1.7 + (animate ? t * 1.15 : 0)) * (1.2 + f * 5.5)
      const width = moonR * (1.05 + f * 3.3) * (0.72 + 0.28 * Math.sin(i * 2.6 + 1))
      const flicker = animate ? 0.55 + 0.45 * Math.pow(Math.sin(i * 2.3 + t * 1.8), 2) : 0.7
      const alpha = level * (0.5 - 0.36 * f) * flicker
      if (alpha < 0.015) continue
      ctx.fillStyle = `rgba(205, 225, 255, ${alpha.toFixed(3)})`
      ctx.beginPath()
      ctx.ellipse(mx + wobble, y, width, Math.max(1.1, depth * 0.0075), 0, 0, TWO_PI)
      ctx.fill()
    }
    ctx.restore()
  }

  /* Ridge silhouette helpers */
  const traceRidge = (
    heights: number[],
    amplitude: number,
    lift: number,
    mirror: boolean,
  ) => {
    const count = heights.length
    ctx.beginPath()
    ctx.moveTo(0, horizon)
    for (let i = 0; i < count; i += 1) {
      const x = (i / (count - 1)) * W
      const h = (heights[i] * amplitude + lift) * H
      const y = mirror ? horizon + h * 0.42 : horizon - h
      ctx.lineTo(x, y)
    }
    ctx.lineTo(W, horizon)
    ctx.closePath()
  }

  // Reflection of the ridges
  ctx.save()
  ctx.fillStyle = mix([2, 3, 8], [5, 9, 24], level)
  ctx.globalAlpha = 0.72
  traceRidge(RIDGE_FAR, 0.17, 0.02, true)
  ctx.fill()
  ctx.restore()

  // Far ridge
  traceRidge(RIDGE_FAR, 0.17, 0.022, false)
  const farFill = ctx.createLinearGradient(0, horizon - 0.2 * H, 0, horizon)
  farFill.addColorStop(0, mix([4, 7, 16], [15, 27, 58], level))
  farFill.addColorStop(1, mix([5, 9, 20], [20, 36, 76], level))
  ctx.fillStyle = farFill
  ctx.fill()

  // Near ridge
  traceRidge(RIDGE_NEAR, 0.1, 0.012, false)
  const nearFill = ctx.createLinearGradient(0, horizon - 0.12 * H, 0, horizon)
  nearFill.addColorStop(0, mix([2, 4, 10], [8, 15, 34], level))
  nearFill.addColorStop(1, mix([3, 5, 12], [11, 20, 44], level))
  ctx.fillStyle = nearFill
  ctx.fill()

  // A soft moonlit rim along the near ridge
  if (level > 0.05) {
    ctx.save()
    ctx.strokeStyle = `rgba(170, 200, 255, ${0.16 * level})`
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < RIDGE_NEAR.length; i += 1) {
      const x = (i / (RIDGE_NEAR.length - 1)) * W
      const y = horizon - (RIDGE_NEAR[i] * 0.1 + 0.012) * H
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.restore()
  }

  // Haze where water meets land
  const haze = ctx.createLinearGradient(0, horizon - 10, 0, horizon + 10)
  haze.addColorStop(0, `rgba(120, 155, 235, ${0.1 * level})`)
  haze.addColorStop(0.5, `rgba(150, 180, 245, ${0.2 * level})`)
  haze.addColorStop(1, 'rgba(150, 180, 245, 0)')
  ctx.fillStyle = haze
  ctx.fillRect(0, horizon - 10, W, 20)

  /* Foreground banks and pines */
  const bankColor = mix([1, 2, 5], [3, 6, 14], level)
  const silhouette = mix([1, 2, 4], [2, 4, 10], level)

  ctx.fillStyle = bankColor
  ctx.beginPath()
  ctx.moveTo(0, H)
  ctx.lineTo(0, H - 0.085 * H)
  ctx.quadraticCurveTo(0.07 * W, H - 0.115 * H, 0.14 * W, H - 0.06 * H)
  ctx.quadraticCurveTo(0.21 * W, H - 0.018 * H, 0.27 * W, H)
  ctx.closePath()
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(W, H)
  ctx.lineTo(W, H - 0.095 * H)
  ctx.quadraticCurveTo(0.92 * W, H - 0.125 * H, 0.85 * W, H - 0.06 * H)
  ctx.quadraticCurveTo(0.79 * W, H - 0.02 * H, 0.73 * W, H)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = silhouette
  for (const tree of PINES) {
    const x = tree.x * W
    const treeH = tree.h * H
    const topY = H - treeH
    const halfW = treeH * tree.spread
    const trunkW = Math.max(2, treeH * 0.05)
    ctx.fillRect(x - trunkW / 2, H - treeH * 0.8, trunkW, treeH * 0.8 + 4)
    for (let tier = 0; tier < 3; tier += 1) {
      const tierTop = topY + tier * treeH * 0.2 + tree.lean * treeH
      const tierBottom = tierTop + treeH * 0.45
      const half = halfW * (0.55 + tier * 0.28)
      const lean = tree.lean * treeH * (0.4 + tier * 0.3)
      ctx.beginPath()
      ctx.moveTo(x + lean, tierTop)
      ctx.lineTo(x + half + lean * 0.3, tierBottom)
      ctx.lineTo(x - half + lean * 0.3, tierBottom)
      ctx.closePath()
      ctx.fill()
    }
  }

  /* Fireflies — most visible once the glare is gone */
  if (level < 0.88) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const strength = 1 - level * 0.92
    for (const fly of FIREFLIES) {
      const fx =
        (fly.x + (animate ? Math.sin(t * fly.speed * 0.42 + fly.phase) * fly.drift : 0)) * W
      const fy =
        (fly.y + (animate ? Math.cos(t * fly.speed * 0.34 + fly.phase * 1.3) * fly.drift * 0.7 : 0)) *
        H
      const pulse = animate
        ? Math.pow(0.5 + 0.5 * Math.sin(t * fly.speed * 1.5 + fly.phase), 2.2)
        : 0.55
      const alpha = strength * (0.18 + 0.82 * pulse)
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, 9)
      glow.addColorStop(0, `rgba(255, 226, 140, ${0.85 * alpha})`)
      glow.addColorStop(0.4, `rgba(226, 255, 130, ${0.28 * alpha})`)
      glow.addColorStop(1, 'rgba(200, 255, 120, 0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(fx, fy, 9, 0, TWO_PI)
      ctx.fill()
      ctx.fillStyle = `rgba(255, 248, 200, ${Math.min(1, alpha * 1.25)})`
      ctx.beginPath()
      ctx.arc(fx, fy, 1.25, 0, TWO_PI)
      ctx.fill()
    }
    ctx.restore()
  }
}

/* ---------------- Component ---------------- */

export function NightLandscape() {
  const { reduceMotion } = useApp()
  const [moonlight, setMoonlight] = useState(1)
  const [split, setSplit] = useState(0.56)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const draggingRef = useRef(false)

  const moonLevel = moonlight

  const canvasRef = useCanvasScene((ctx, width, height, time) => {
    // Left of the divider: moonlit world. Right of the divider: moonless.
    drawNightScene(ctx, width, height, moonLevel, time, !reduceMotion)
    const splitX = Math.round(split * width * 100) / 100
    ctx.save()
    ctx.beginPath()
    ctx.rect(splitX, 0, width - splitX, height)
    ctx.clip()
    drawNightScene(ctx, width, height, 0, time, !reduceMotion)
    ctx.restore()
  })

  const updateFromClientX = (clientX: number) => {
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    if (rect.width <= 0) return
    setSplit(clamp((clientX - rect.left) / rect.width, 0.06, 0.94))
  }

  const onHandlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Older browsers may not support pointer capture; dragging still works.
    }
    updateFromClientX(event.clientX)
  }

  const onHandlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return
    updateFromClientX(event.clientX)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch {
      // Already released.
    }
  }

  const onHandleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.12 : 0.04
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setSplit((value) => clamp(value - step, 0.06, 0.94))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setSplit((value) => clamp(value + step, 0.06, 0.94))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setSplit(0.06)
    } else if (event.key === 'End') {
      event.preventDefault()
      setSplit(0.94)
    }
  }

  const pct = Math.round(moonlight * 100)
  const splitPct = Math.round(split * 100)

  const skyReadout =
    moonlight > 0.75
      ? 'Washed in silver-blue'
      : moonlight > 0.3
        ? 'Dim, moon-shadowed blue'
        : 'Black, lifted only by starlight and airglow'
  const milkyReadout =
    moonlight > 0.7
      ? 'Lost in lunar glare'
      : moonlight > 0.3
        ? 'A faint band, glimpsed'
        : 'Arching from horizon to horizon'
  const shadowReadout =
    moonlight > 0.6
      ? 'Soft, cold and visible'
      : moonlight > 0.1
        ? 'Barely there'
        : 'None — just starlight'

  return (
    <SimFrame
      label="Nightfall comparator"
      footnote="Artistic visualisation · moonlight brightness is exaggerated for contrast · real full-Moon light is only a tiny fraction of daylight, too faint for our colour vision to work well."
    >
      <div
        ref={stageRef}
        className="sim-canvas-wrap relative min-h-[420px] overflow-hidden bg-[#02040a] sm:min-h-[500px] lg:min-h-[580px]"
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Illustrated lake at night. Left of the divider the scene is lit by ${pct} percent moonlight; right of the divider is the same landscape without the Moon.`}
          className="absolute inset-0 h-full w-full"
        />

        {/* Comparison labels */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[5] flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
          <span className="mono rounded-full border border-cyan/25 bg-space/60 px-3 py-1.5 text-[9px] uppercase tracking-[0.14em] text-cyan/90 backdrop-blur-sm">
            With Moon · {pct}%
          </span>
          <span className="mono rounded-full border border-lunar/15 bg-space/60 px-3 py-1.5 text-[9px] uppercase tracking-[0.14em] text-lunar/70 backdrop-blur-sm">
            Without Moon
          </span>
        </div>

        {/* Draggable divider */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Comparison divider between the moonlit and moonless night"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={splitPct}
          aria-valuetext={`${splitPct} percent of the scene shows the moonlit view`}
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onHandleKeyDown}
          className="group absolute inset-y-0 z-10 w-11 -translate-x-1/2 cursor-ew-resize touch-none select-none outline-none"
          style={{ left: `${split * 100}%` }}
        >
          <span
            className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-white/10 via-white/75 to-white/10 shadow-[0_0_14px_rgba(217,226,242,0.55)]"
            aria-hidden="true"
          />
          <span
            className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/45 bg-space/80 text-lunar shadow-[0_8px_34px_rgba(0,0,0,0.6),0_0_24px_rgba(103,232,249,0.2)] backdrop-blur-md transition-transform duration-300 ease-cinematic group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-cyan group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-space"
            aria-hidden="true"
          >
            <ChevronsLeftRight size={18} strokeWidth={1.6} />
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-1/2 z-[5] -translate-x-1/2 sm:bottom-4">
          <span className="mono whitespace-nowrap rounded-full border border-lunar/12 bg-space/55 px-3 py-1.5 text-[9px] uppercase tracking-[0.14em] text-lunar/55 backdrop-blur-sm">
            Drag the line to compare
          </span>
        </div>
      </div>

      <div className="grid border-t border-lunar/10 md:grid-cols-[1.05fr_0.95fr]">
        <div className="border-b border-lunar/10 p-5 md:border-b-0 md:border-r md:p-6">
          <Range
            label="Moonlight in the sky"
            value={Math.round(moonlight * 100)}
            min={0}
            max={100}
            step={1}
            onChange={(value) => setMoonlight(value / 100)}
            display={`${pct}%`}
            minLabel="Moonless"
            maxLabel="Bright full Moon"
            hint="Artistic brightness. Lower the moonlight to watch faint stars and the Milky Way emerge — and notice the fireflies."
            valueText={`${pct} percent moonlight`}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="chip"
              aria-pressed={Math.abs(moonlight - 1) < 0.01}
              onClick={() => setMoonlight(1)}
            >
              Full Moon
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={Math.abs(moonlight - 0.4) < 0.02}
              onClick={() => setMoonlight(0.4)}
            >
              Half-lit
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={moonlight < 0.01}
              onClick={() => setMoonlight(0)}
            >
              Moonless
            </button>
          </div>
          {moonlight < 0.02 && (
            <p className="mt-3 text-[11.5px] leading-relaxed text-lunar/45">
              At 0% both sides are the same dark night. Raise the moonlight to give the left
              side its Moon back.
            </p>
          )}
        </div>

        <div className="p-5 md:p-6">
          <span className="note-label mb-4">What the darkness reveals</span>
          <dl className="space-y-3.5">
            <div className="flex items-baseline justify-between gap-4 border-b border-lunar/8 pb-3">
              <dt className="text-[12.5px] text-lunar/48">Night sky</dt>
              <dd className="text-right text-[12.5px] text-lunar/82">{skyReadout}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-lunar/8 pb-3">
              <dt className="text-[12.5px] text-lunar/48">Milky Way</dt>
              <dd className="text-right text-[12.5px] text-lunar/82">{milkyReadout}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[12.5px] text-lunar/48">Moon-cast shadows</dt>
              <dd className="text-right text-[12.5px] text-lunar/82">{shadowReadout}</dd>
            </div>
          </dl>
          <p className="mt-4 text-[11.5px] leading-relaxed text-lunar/42">
            Moonlight is simply reflected sunlight. A full Moon is bright enough to cast faint
            shadows and wash out the Milky Way, yet far too dim for our colour vision to work
            well. Remove it and the night does not become empty — it becomes{' '}
            <span className="text-lunar/70">clearer</span>.
          </p>
        </div>
      </div>
    </SimFrame>
  )
}

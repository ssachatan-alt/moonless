import earthDayUrl from '../assets/planets/earth_day.jpg'
import earthLightsUrl from '../assets/planets/earth_lights.png'
import moonUrl from '../assets/planets/moon.jpg'
import { clamp, smoothstep } from './utils'

/**
 * A tiny software renderer for Canvas 2D.
 *
 * It maps real NASA equirectangular textures onto a sphere one pixel at a
 * time: lighting, terminator, city lights on the night side, and true lunar
 * phases. Fixed-size scratch buffers keep it fast enough for 60 fps diagrams.
 */

interface TextureData {
  data: Uint8ClampedArray
  width: number
  height: number
}

const sourceTextures: {
  day: TextureData | null
  lights: TextureData | null
  moon: TextureData | null
} = { day: null, lights: null, moon: null }

let loadPromise: Promise<void> | null = null

function readTexture(url: string, maxWidth: number): Promise<TextureData | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null)
      return
    }
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / Math.max(1, image.naturalWidth))
        const width = Math.max(2, Math.round(image.naturalWidth * scale))
        const height = Math.max(2, Math.round(image.naturalHeight * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) {
          resolve(null)
          return
        }
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(image, 0, 0, width, height)
        const pixels = ctx.getImageData(0, 0, width, height)
        resolve({ data: pixels.data, width, height })
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = url
  })
}

/** Begin loading the textures once; resolves even if loading fails. */
export function primePlanetTextures(): Promise<void> {
  if (!loadPromise) {
    loadPromise = Promise.all([
      readTexture(earthDayUrl, 1024),
      readTexture(earthLightsUrl, 1024),
      readTexture(moonUrl, 512),
    ]).then(([day, lights, moon]) => {
      sourceTextures.day = day
      sourceTextures.lights = lights
      sourceTextures.moon = moon
    })
  }
  return loadPromise
}

function ensureLoading(): void {
  if (!loadPromise) void primePlanetTextures()
}

interface Scratch {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  image: ImageData
}

const scratchBySize = new Map<number, Scratch>()

function getScratch(size: number): Scratch | null {
  const cached = scratchBySize.get(size)
  if (cached) return cached
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const scratch: Scratch = { canvas, ctx, image: ctx.createImageData(size, size) }
  scratchBySize.set(size, scratch)
  return scratch
}

/** Bilinear sample. `u` is wrapped; `v` is clamped. */
function sampleTexture(
  texture: TextureData,
  u: number,
  v: number,
  out: [number, number, number],
): void {
  const { data, width, height } = texture
  const x = ((u % 1) + 1) % 1 * width - 0.5
  const y = clamp(v, 0, 1) * (height - 1)
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const x1 = ((x0 + 1) % width + width) % width
  const xa = ((x0 % width) + width) % width
  const ya = clamp(y0, 0, height - 1)
  const yb = clamp(y0 + 1, 0, height - 1)
  const i00 = (ya * width + xa) * 4
  const i10 = (ya * width + x1) * 4
  const i01 = (yb * width + xa) * 4
  const i11 = (yb * width + x1) * 4
  const w00 = (1 - fx) * (1 - fy)
  const w10 = fx * (1 - fy)
  const w01 = (1 - fx) * fy
  const w11 = fx * fy
  out[0] = data[i00] * w00 + data[i10] * w10 + data[i01] * w01 + data[i11] * w11
  out[1] = data[i00 + 1] * w00 + data[i10 + 1] * w10 + data[i01 + 1] * w01 + data[i11 + 1] * w11
  out[2] = data[i00 + 2] * w00 + data[i10 + 2] * w10 + data[i01 + 2] * w01 + data[i11 + 2] * w11
}

export interface DrawEarthOptions {
  /** Spin around the polar axis, in radians. */
  rotation?: number
  /** Axial tilt in radians; positive tilts the north pole toward screen-right. */
  tilt?: number
  /** Direction of sunlight in the screen plane; 0 = from the right, PI = from the left. */
  sunAngle?: number
  /** Night-side base brightness (0–1). */
  ambient?: number
  /** Blend city lights into the night side. */
  nightLights?: boolean
}

/** Paint a soft atmospheric halo + a textured, shaded Earth disc. */
export function drawEarthSphere(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  options: DrawEarthOptions = {},
): void {
  if (radius < 1) return
  ensureLoading()
  const {
    rotation = 0,
    tilt = 0,
    sunAngle = 0,
    ambient = 0.13,
    nightLights = true,
  } = options

  // Atmosphere halo.
  const haloRadius = radius * 1.24
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, haloRadius)
  halo.addColorStop(0, 'rgba(96, 162, 255, 0.36)')
  halo.addColorStop(0.4, 'rgba(64, 126, 255, 0.12)')
  halo.addColorStop(1, 'rgba(64, 126, 255, 0)')
  ctx.fillStyle = halo
  ctx.beginPath()
  ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2)
  ctx.fill()

  const day = sourceTextures.day
  const lights = nightLights ? sourceTextures.lights : null

  if (!day) {
    // Texture still loading (or unavailable): a clean stylised globe.
    const fallback = ctx.createRadialGradient(
      cx + Math.cos(sunAngle) * radius * 0.45,
      cy + Math.sin(sunAngle) * radius * 0.45,
      radius * 0.1,
      cx,
      cy,
      radius,
    )
    fallback.addColorStop(0, '#5ea0ff')
    fallback.addColorStop(0.55, '#1c4ea8')
    fallback.addColorStop(1, '#0a1c40')
    ctx.fillStyle = fallback
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  const size = clamp(Math.ceil((radius * 2.2) / 16) * 16, 96, 384)
  const scratch = getScratch(size)
  if (!scratch) return
  const { image, ctx: scratchCtx, canvas } = scratch
  const data = image.data
  data.fill(0)

  const half = size / 2
  const invHalf = 1 / half
  const sinT = Math.sin(tilt)
  const cosT = Math.cos(tilt)
  const lLen = Math.hypot(Math.cos(sunAngle), Math.sin(sunAngle), 0.24)
  const Lx = Math.cos(sunAngle) / lLen
  const Ly = Math.sin(sunAngle) / lLen
  const Lz = 0.24 / lLen
  const dayColor: [number, number, number] = [0, 0, 0]
  const lightColor: [number, number, number] = [0, 0, 0]
  const twoPi = Math.PI * 2

  for (let j = 0; j < size; j += 1) {
    const ny = (j + 0.5 - half) * invHalf
    const ny2 = ny * ny
    for (let i = 0; i < size; i += 1) {
      const nx = (i + 0.5 - half) * invHalf
      const rr = nx * nx + ny2
      if (rr > 1) continue
      const nz = Math.sqrt(1 - rr)

      // Rotate the sphere-space point by -tilt around the view axis so the
      // texture's poles follow the drawn axis, then add rotation as longitude.
      const yUp = nx * sinT - ny * cosT
      const xEast = nx * cosT + ny * sinT
      const lat = Math.asin(clamp(yUp, -1, 1))
      let u = (Math.atan2(xEast, nz) + rotation) / twoPi + 0.5
      u -= Math.floor(u)
      const v = 0.5 - lat / Math.PI

      sampleTexture(day, u, v, dayColor)

      const ndl = nx * Lx + ny * Ly + nz * Lz
      const lit = smoothstep(-0.1, 0.36, ndl)
      const diffuse = Math.pow(Math.max(ndl, 0), 0.6)
      const brightness = ambient + (1 - ambient) * lit * (0.5 + 0.5 * diffuse)

      let r = dayColor[0] * brightness
      let g = dayColor[1] * brightness
      let b = dayColor[2] * brightness

      // Atmospheric rim scatter, strongest on the sunlit limb.
      const rim = Math.pow(1 - nz, 2.6) * (0.2 + 0.8 * lit)
      r += 42 * rim
      g += 104 * rim
      b += 218 * rim

      // Warm city lights on the night side.
      if (lights && ndl < 0.16) {
        const night = 1 - smoothstep(-0.08, 0.16, ndl)
        sampleTexture(lights, u, v, lightColor)
        r += lightColor[0] * night * 1.25
        g += lightColor[1] * night * 1.1
        b += lightColor[2] * night * 0.72
      }

      const index = (j * size + i) * 4
      data[index] = r > 255 ? 255 : r
      data[index + 1] = g > 255 ? 255 : g
      data[index + 2] = b > 255 ? 255 : b
      data[index + 3] = 255
    }
  }

  scratchCtx.putImageData(image, 0, 0)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, cx - radius, cy - radius, radius * 2, radius * 2)
  ctx.restore()
}

export interface DrawMoonOptions {
  /** 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter. */
  phase?: number
  brightness?: number
  glow?: number
}

/** Paint a phase-accurate Moon using the NASA lunar texture. */
export function drawMoonPhase(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  options: DrawMoonOptions = {},
): void {
  if (radius < 1) return
  ensureLoading()
  const { phase = 0.5, brightness = 1, glow = 0.55 } = options
  const normalized = ((phase % 1) + 1) % 1
  const phi = normalized * Math.PI * 2
  const illumination = (1 - Math.cos(phi)) / 2

  if (glow > 0.01 && brightness > 0.01) {
    const glowAlpha = glow * brightness * (0.22 + 0.78 * illumination)
    const reach = radius * 4.2
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, reach)
    halo.addColorStop(0, `rgba(198, 220, 255, ${0.4 * glowAlpha})`)
    halo.addColorStop(0.32, `rgba(150, 190, 255, ${0.14 * glowAlpha})`)
    halo.addColorStop(1, 'rgba(110, 150, 255, 0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(cx, cy, reach, 0, Math.PI * 2)
    ctx.fill()
  }

  const moon = sourceTextures.moon
  if (!moon) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(226, 233, 245, ${0.25 + 0.75 * illumination})`
    ctx.fill()
    ctx.restore()
    return
  }

  const size = clamp(Math.ceil((radius * 2.4) / 8) * 8, 48, 200)
  const scratch = getScratch(size)
  if (!scratch) return
  const { image, ctx: scratchCtx, canvas } = scratch
  const data = image.data
  data.fill(0)

  const half = size / 2
  const invHalf = 1 / half
  // Phase 0: light from behind the Moon (0,0,-1). Phase 0.5: light from viewer (0,0,1).
  // Growing phases are lit from screen-right.
  const Lx = Math.sin(phi)
  const Lz = -Math.cos(phi)
  const color: [number, number, number] = [0, 0, 0]

  for (let j = 0; j < size; j += 1) {
    const ny = (j + 0.5 - half) * invHalf
    const ny2 = ny * ny
    for (let i = 0; i < size; i += 1) {
      const nx = (i + 0.5 - half) * invHalf
      const rr = nx * nx + ny2
      if (rr > 1) continue
      const nz = Math.sqrt(1 - rr)
      const ndl = nx * Lx + nz * Lz
      const alpha = smoothstep(-0.022, 0.022, ndl)
      if (alpha <= 0.003) continue

      let u = Math.atan2(nx, nz) / (Math.PI * 2) + 0.5 + 0.22
      u -= Math.floor(u)
      const v = 0.5 - Math.asin(clamp(ny, -1, 1)) / Math.PI
      sampleTexture(moon, u, v, color)

      const shade = (0.28 + 0.86 * smoothstep(0.0, 0.62, ndl)) * brightness
      const index = (j * size + i) * 4
      data[index] = Math.min(255, color[0] * shade * 1.04)
      data[index + 1] = Math.min(255, color[1] * shade)
      data[index + 2] = Math.min(255, color[2] * shade * 0.98)
      data[index + 3] = Math.round(alpha * 255)
    }
  }

  scratchCtx.putImageData(image, 0, 0)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(canvas, cx - radius, cy - radius, radius * 2, radius * 2)
  ctx.restore()
}

/** A soft neutral starfield painter shared by canvas scenes. */
export function paintSkyGradient(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonAlpha = 0.2,
): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, '#03050c')
  gradient.addColorStop(0.55, '#060b1c')
  gradient.addColorStop(1, '#0a1430')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const glow = ctx.createLinearGradient(0, height * 0.45, 0, height)
  glow.addColorStop(0, 'rgba(48, 92, 190, 0)')
  glow.addColorStop(1, `rgba(48, 92, 190, ${horizonAlpha})`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)
}

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RotateCcw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useCanvasScene } from '../../hooks/useCanvasScene'
import { useInView } from '../../hooks/useInView'
import { drawEarthSphere, drawMoonPhase } from '../../lib/canvasEarth'
import {
  MOON_DISTANCE_KM,
  MOON_DISTANCE_MAX_KM,
  MOON_DISTANCE_MIN_KM,
  compressedMoonRadius,
  daylightHours,
  lunarTidalFactor,
  relativeMoonlight,
  solarTidalShare,
  springTidalIndex,
} from '../../lib/physics'
import { PRESETS, type PresetKey } from '../../lib/constants'
import { clamp, cn, degToRad, formatInt, seededRandom } from '../../lib/utils'
import { Range } from '../ui/Range'
import { SimFrame } from '../ui/SimFrame'
import { Toggle } from '../ui/Toggle'
import {
  createEarth,
  createGalaxyBand,
  createMoon,
  createRenderer,
  createStarfield,
  disposeObject,
  loadPlanetTextures,
  supportsWebGL,
} from '../three/sceneKit'

const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[]
const TWO_PI = Math.PI * 2

const FALLBACK_STARS = (() => {
  const random = seededRandom(5521)
  return Array.from({ length: 110 }, () => ({
    x: random(),
    y: random(),
    radius: 0.5 + Math.pow(random(), 2.6) * 1.4,
    alpha: 0.3 + random() * 0.6,
    phase: random() * Math.PI * 2,
    speed: 0.5 + random() * 1.2,
  }))
})()

interface SandboxConfig {
  moonOn: boolean
  mass: number
  distanceKm: number
  tiltDeg: number
  rotationHours: number
  reflectivity: number
  reduceMotion: boolean
}

const INITIAL: Omit<SandboxConfig, 'reduceMotion'> = {
  moonOn: true,
  mass: 1,
  distanceKm: MOON_DISTANCE_KM,
  tiltDeg: 23.4,
  rotationHours: 24,
  reflectivity: 1,
}

/* ---------------- 2D fallback renderer (no WebGL / while loading) ---------------- */

function SandboxFallback({
  moonOn,
  mass,
  distanceKm,
  tiltDeg,
  rotationHours,
  reflectivity,
  reduceMotion,
}: SandboxConfig) {
  const spinRef = useRef(0)

  const canvasRef = useCanvasScene((ctx, W, H, time, delta) => {
    const t = reduceMotion ? 0 : time
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#03050d')
    bg.addColorStop(0.55, '#050a1b')
    bg.addColorStop(1, '#02040a')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    for (const star of FALLBACK_STARS) {
      const twinkle = reduceMotion ? 0.85 : 0.68 + 0.32 * Math.sin(t * star.speed + star.phase)
      ctx.globalAlpha = star.alpha * twinkle * (0.55 + 0.45 * (moonOn ? 1 - 0.35 * reflectivity : 1))
      ctx.fillStyle = '#d9e6ff'
      ctx.beginPath()
      ctx.arc(star.x * W, star.y * H, star.radius, 0, TWO_PI)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    const narrow = W < 720 || W / Math.max(H, 1) < 1.12
    const cx = W * (narrow ? 0.46 : 0.56)
    const cy = H * (narrow ? 0.44 : 0.5)
    const R = clamp(Math.min(W * (narrow ? 0.19 : 0.15), H * 0.22), 40, 104)
    const norm = clamp((distanceKm - MOON_DISTANCE_MIN_KM) / (MOON_DISTANCE_MAX_KM - MOON_DISTANCE_MIN_KM), 0, 1)
    const orbitR = R * (1.95 + norm * 0.95)

    // Orbit guide
    ctx.save()
    ctx.strokeStyle = moonOn ? 'rgba(160, 190, 255, 0.22)' : 'rgba(160, 190, 255, 0.05)'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 6])
    ctx.beginPath()
    ctx.ellipse(cx, cy, orbitR, orbitR * 0.42, -0.16, 0, TWO_PI)
    ctx.stroke()
    ctx.restore()

    if (!reduceMotion) {
      spinRef.current += delta * clamp(0.55 * (24 / rotationHours), 0.14, 2.6)
    }

    drawEarthSphere(ctx, cx, cy, R, {
      rotation: 0.9 + spinRef.current,
      tilt: degToRad(tiltDeg) * 0.8,
      sunAngle: 0,
      ambient: 0.12,
    })

    if (moonOn) {
      const ang = reduceMotion ? 2.4 : t * clamp(0.22 * Math.pow(384400 / distanceKm, 1.5), 0.08, 0.44) + 2.2
      const mx = cx + Math.cos(ang) * orbitR
      const my = cy + Math.sin(ang) * orbitR * 0.42 - Math.cos(ang - 0.4) * orbitR * 0.14
      const moonR = clamp(R * 0.34 * Math.cbrt(mass), R * 0.18, R * 0.58)
      drawMoonPhase(ctx, mx, my, moonR, {
        phase: 0.5,
        brightness: clamp(0.6 + 0.32 * reflectivity, 0.5, 1.15),
        glow: clamp(0.25 + 0.25 * reflectivity, 0.2, 0.7),
      })
    }
  })

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Simplified 2D illustration of your planet, with the Moon orbiting when present."
      className="absolute inset-0 h-full w-full"
    />
  )
}

/* ---------------- Feedback copy ---------------- */

function buildInsights(config: {
  moonOn: boolean
  lunarFactor: number
  peakIndex: number
  relMoon: number
  mass: number
  distanceKm: number
  tiltDeg: number
  rotationHours: number
  june: number
  dec: number
}): string[] {
  const notes: string[] = []
  const { moonOn, lunarFactor, peakIndex, relMoon, mass, distanceKm, tiltDeg, rotationHours, june, dec } = config

  if (!moonOn) {
    notes.push(
      'With no Moon, the Sun alone raises tides: peak forcing drops to about 0.31× today’s spring tide, and the spring–neap rhythm disappears.',
    )
  } else if (lunarFactor >= 1.55) {
    notes.push(
      `The Moon’s tidal pull climbs to ${lunarFactor.toFixed(2)}× today’s, pushing peak tide forcing to ${peakIndex.toFixed(2)}×. Tidal forces scale with mass ÷ distance³, so small changes add up fast.`,
    )
  } else if (lunarFactor <= 0.55) {
    notes.push(
      `Lunar tidal forcing falls to ${lunarFactor.toFixed(2)}× today’s (peak ${peakIndex.toFixed(2)}× spring tides). The Sun’s share grows to ${Math.round(solarTidalShare(lunarFactor) * 100)}%, but solar tides alone cannot match today’s alignment rhythm.`,
    )
  } else {
    notes.push(
      moonOn
        ? `Tidal forcing stays near today’s: peak spring tides reach ${peakIndex.toFixed(2)}× and the Moon provides ${Math.round((1 - solarTidalShare(lunarFactor)) * 100)}% of the pull.`
        : 'Solar tides only.',
    )
  }

  if (tiltDeg >= 42) {
    notes.push(
      `At ${tiltDeg.toFixed(1)}° of tilt, seasons turn extreme: at 45°N the June solstice brings ${june.toFixed(0)} h of daylight and December only ${dec.toFixed(0)} h.`,
    )
  } else if (tiltDeg < 8) {
    notes.push(
      `With only ${tiltDeg.toFixed(1)}° of tilt, the Sun stays near the equator all year — 45°N gets about ${june.toFixed(1)} h of daylight in June and ${dec.toFixed(1)} h in December. Seasons nearly vanish.`,
    )
  } else if (tiltDeg > 27) {
    notes.push(
      `A ${tiltDeg.toFixed(1)}° tilt sharpens the seasons: 45°N swings from ${june.toFixed(1)} h of June daylight to ${dec.toFixed(1)} h in December.`,
    )
  }

  if (rotationHours <= 9) {
    notes.push(
      `A ${rotationHours.toFixed(1)} h day means Earth spins ${(24 / rotationHours).toFixed(1)}× faster than today. Weather systems and ocean currents would be far more tightly wound — this is illustrative physics, not a climate forecast.`,
    )
  } else if (rotationHours >= 36) {
    notes.push(
      `With a ${rotationHours.toFixed(1)} h day, Earth turns slowly enough that a single day outlasts a terrestrial-style night–day rhythm — weeks of sunlight and weeks of dark would reshape climates.`,
    )
  }

  if (moonOn && relMoon >= 1.75) {
    notes.push(
      `A full-Moon night would shine about ${relMoon.toFixed(1)}× brighter than today’s — enough to wash out far more stars, though still a tiny fraction of daylight.`,
    )
  } else if (moonOn && relMoon <= 0.5) {
    notes.push(
      `Full-Moon light drops to ${relMoon.toFixed(2)}× today’s — dimmer, rarer-feeling nights where faint stars and the Milky Way stand out on every clear evening.`,
    )
  }

  if (mass !== 1 && moonOn) {
    const orbitDays = 27.3 * Math.pow(distanceKm / MOON_DISTANCE_KM, 1.5)
    notes.push(
      `Orbit period ≈ ${orbitDays.toFixed(1)} days (Kepler’s third law, scaled from today). A ${mass === 1 ? 'normal-mass' : `${mass.toFixed(2)}-Moon-mass`} companion at ${formatInt(distanceKm)} km would lap Earth on this timescale.`,
    )
  }

  if (notes.length < 2) {
    notes.push(
      'This is close to the Earth we know: a large stabilising Moon, a 24-hour spin, and seasons you would recognise. Nudge a slider to see which parts of that balance matter most.',
    )
  }
  return notes.slice(0, 4)
}

/* ---------------- Three.js scene ---------------- */

interface Layout {
  narrow: boolean
  camX: number
  camY: number
  camZ: number
  lookX: number
  lookY: number
  earthX: number
  earthY: number
  earthScale: number
  orbitMin: number
  orbitSpan: number
}

export function SandboxLab() {
  const { reduceMotion, playTone } = useApp()
  const { ref: stageRef, inView } = useInView<HTMLDivElement>({ rootMargin: '260px 0px', once: true })
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [mounted, setMounted] = useState(false)
  const [supported] = useState(() => supportsWebGL())
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)

  const [moonOn, setMoonOn] = useState(INITIAL.moonOn)
  const [mass, setMass] = useState(INITIAL.mass)
  const [distanceKm, setDistanceKm] = useState(INITIAL.distanceKm)
  const [tiltDeg, setTiltDeg] = useState(INITIAL.tiltDeg)
  const [rotationHours, setRotationHours] = useState(INITIAL.rotationHours)
  const [reflectivity, setReflectivity] = useState(INITIAL.reflectivity)
  const [preset, setPreset] = useState<PresetKey | null>('present')

  const configRef = useRef<SandboxConfig>({
    moonOn,
    mass,
    distanceKm,
    tiltDeg,
    rotationHours,
    reflectivity,
    reduceMotion,
  })
  configRef.current = { moonOn, mass, distanceKm, tiltDeg, rotationHours, reflectivity, reduceMotion }

  useEffect(() => {
    if (inView) setMounted(true)
  }, [inView])

  useEffect(() => {
    if (!mounted || !supported) return
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return
    const stageEl = stage
    const canvasEl = canvas

    let cancelled = false
    let scene: THREE.Scene | null = null
    let raf = 0
    let running = false
    let visible = true
    let readySent = false
    let stopLoop = () => {}
    const cleanupFns: Array<() => void> = []

    const onContextLost = (event: Event) => {
      event.preventDefault()
      if (!cancelled) setFailed(true)
      stopLoop()
    }
    canvas.addEventListener('webglcontextlost', onContextLost)
    cleanupFns.push(() => canvas.removeEventListener('webglcontextlost', onContextLost))

    async function init() {
      let textures
      try {
        textures = await loadPlanetTextures()
      } catch {
        if (!cancelled) setFailed(true)
        return
      }
      if (cancelled) return

      let r: THREE.WebGLRenderer
      try {
        r = createRenderer(canvasEl, 1.7)
      } catch {
        if (!cancelled) setFailed(true)
        return
      }

      scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 240)

      const ambient = new THREE.AmbientLight(new THREE.Color('#2c416a'), 0.78)
      scene.add(ambient)

      const sunlight = new THREE.DirectionalLight(new THREE.Color('#fff2dd'), 3.3)
      sunlight.position.set(-6, 4, 6)
      scene.add(sunlight)

      const rimLight = new THREE.DirectionalLight(new THREE.Color('#4d86ff'), 1.3)
      rimLight.position.set(5, -2, -4)
      scene.add(rimLight)

      const stars = createStarfield({
        count: 1900,
        radiusMin: 24,
        radiusMax: 76,
        size: 0.95,
        opacity: 0.92,
        seed: 4242,
      })
      scene.add(stars.points)

      const band = createGalaxyBand({ count: 1500, seed: 1717 })
      const bandGroup = new THREE.Group()
      bandGroup.add(band.points)
      bandGroup.rotation.set(1.02, 0.14, 0.42)
      bandGroup.position.set(0, 0, -46)
      scene.add(bandGroup)

      const earth = createEarth(textures, 1.62, 72)
      scene.add(earth.root)

      const moon = createMoon(textures, 1, 40)
      const orbitPoints: THREE.Vector3[] = []
      for (let i = 0; i < 180; i += 1) {
        const a = (i / 180) * Math.PI * 2
        orbitPoints.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0))
      }
      const orbitMaterial = new THREE.LineBasicMaterial({
        color: new THREE.Color('#93b7ff'),
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      })
      const orbitLine = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(orbitPoints),
        orbitMaterial,
      )
      const orbitPlane = new THREE.Group()
      orbitPlane.rotation.x = -1.16
      orbitPlane.add(orbitLine)
      const pivot = new THREE.Group()
      orbitPlane.add(pivot)
      pivot.add(moon.group)
      scene.add(orbitPlane)

      const layout: Layout = {
        narrow: false,
        camX: 0,
        camY: 1.9,
        camZ: 14.6,
        lookX: 0.72,
        lookY: 0,
        earthX: 0.82,
        earthY: 0,
        earthScale: 1,
        orbitMin: 2.75,
        orbitSpan: 1.4,
      }

      const applyLayout = () => {
        const width = Math.max(1, stageEl.clientWidth)
        const height = Math.max(1, stageEl.clientHeight)
        const aspect = width / height
        const narrow = width < 700 || aspect < 1.12

        if (narrow) {
          layout.narrow = true
          layout.camX = 0
          layout.camY = 1.6
          layout.camZ = 15.2
          layout.lookX = 0.2
          layout.lookY = -0.3
          layout.earthX = 0.35
          layout.earthY = -0.25
          layout.earthScale = 0.9
          layout.orbitMin = 2.05
          layout.orbitSpan = 1.3
        } else {
          layout.narrow = false
          layout.camX = 0
          layout.camY = 1.9
          layout.camZ = 14.6
          layout.lookX = 0.72
          layout.lookY = 0
          layout.earthX = 0.82
          layout.earthY = 0
          layout.earthScale = 1
          layout.orbitMin = 2.75
          layout.orbitSpan = 1.4
        }

        camera.aspect = aspect
        camera.fov = narrow ? 36 : 34
        camera.updateProjectionMatrix()

        earth.root.position.set(layout.earthX, layout.earthY, 0)
        earth.root.scale.setScalar(layout.earthScale)
        orbitPlane.position.set(layout.earthX, layout.earthY, 0)
      }

      const resize = () => {
        const width = Math.max(1, stageEl.clientWidth)
        const height = Math.max(1, stageEl.clientHeight)
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7))
        r.setSize(width, height, false)
        stars.setPixelRatio(r.getPixelRatio())
        band.setPixelRatio(r.getPixelRatio())
        applyLayout()
      }
      resize()

      let resizeObserver: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(stageEl)
        cleanupFns.push(() => resizeObserver?.disconnect())
      } else {
        window.addEventListener('resize', resize)
        cleanupFns.push(() => window.removeEventListener('resize', resize))
      }

      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 }
      const onPointerMove = (event: PointerEvent) => {
        pointer.targetX = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
        pointer.targetY = -((event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1)
      }
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      cleanupFns.push(() => window.removeEventListener('pointermove', onPointerMove))

      let angle = 2.35
      let spin = 0.85
      let tiltCur = -degToRad(configRef.current.tiltDeg)
      let orbitCur = layout.orbitMin + 0.47 * layout.orbitSpan
      let fadeCur = configRef.current.moonOn ? 1 : 0
      let orbitOpacity = configRef.current.moonOn ? 0.2 : 0.035
      let moonTint = 0.94
      let lastFrame = 0
      let elapsed = 0

      const loop = () => {
        if (!running || cancelled) return
        raf = window.requestAnimationFrame(loop)

        const now = performance.now()
        const delta = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
        lastFrame = now
        elapsed += delta
        const time = elapsed
        const config = configRef.current

        stars.update(time)
        band.update(time)

        const distNorm = clamp(
          (config.distanceKm - MOON_DISTANCE_MIN_KM) /
            (MOON_DISTANCE_MAX_KM - MOON_DISTANCE_MIN_KM),
          0,
          1,
        )
        const targetOrbit = layout.orbitMin + distNorm * layout.orbitSpan
        const targetTilt = -degToRad(config.tiltDeg)
        const targetFade = config.moonOn ? 1 : 0
        const easeOrbit = 1 - Math.exp(-delta * 4)
        const easeTilt = 1 - Math.exp(-delta * 5)
        const easeFade = 1 - Math.exp(-delta * 5)

        orbitCur += (targetOrbit - orbitCur) * easeOrbit
        tiltCur += (targetTilt - tiltCur) * easeTilt
        fadeCur += (targetFade - fadeCur) * easeFade

        earth.root.position.set(layout.earthX, layout.earthY, 0)
        orbitPlane.position.set(layout.earthX, layout.earthY, 0)
        earth.tilt.rotation.z = tiltCur

        if (config.reduceMotion) {
          spin = 0.95
        } else {
          spin += delta * clamp(0.5 * (24 / config.rotationHours), 0.1, 2.4)
          if (config.moonOn) {
            angle += delta * clamp(0.17 * Math.pow(384400 / config.distanceKm, 1.5), 0.07, 0.4)
          }
        }
        earth.spin.rotation.y = spin
        earth.clouds.rotation.y = 0.55 + spin * 0.16 + (config.reduceMotion ? 0 : time * 0.02)
        pivot.rotation.z = angle

        const moonRadius = compressedMoonRadius(config.mass) * Math.max(fadeCur, 0.0001)
        moon.group.position.set(orbitCur, 0, 0)
        moon.group.scale.setScalar(moonRadius)
        moon.group.visible = fadeCur > 0.006
        moon.material.opacity = fadeCur
        const reflect = config.moonOn ? config.reflectivity : 1
        const brightness = clamp(
          0.14 + 0.3 * clamp(relativeMoonlight(config.mass, config.distanceKm, reflect, true), 0, 2.2),
          0.1,
          0.72,
        )
        moon.glowMaterial.opacity = fadeCur * brightness
        const targetTint = clamp(0.7 + 0.24 * reflect, 0.6, 1.12)
        moonTint += (targetTint - moonTint) * easeFade
        moon.material.color.setRGB(moonTint, moonTint, moonTint)

        orbitLine.scale.setScalar(orbitCur)
        orbitOpacity += ((config.moonOn ? 0.2 : 0.035) - orbitOpacity) * easeFade
        orbitMaterial.opacity = orbitOpacity

        ambient.intensity = 0.74 + 0.06 * Math.sin(time * 0.4)

        const parallax = config.reduceMotion ? 0 : 1
        pointer.x += (pointer.targetX * parallax - pointer.x) * (1 - Math.exp(-delta * 2.2))
        pointer.y += (pointer.targetY * parallax - pointer.y) * (1 - Math.exp(-delta * 2.2))
        camera.position.set(
          layout.camX + pointer.x * (layout.narrow ? 0.12 : 0.32),
          layout.camY + pointer.y * (layout.narrow ? 0.08 : 0.16),
          layout.camZ,
        )
        camera.lookAt(layout.lookX, layout.lookY, 0)

        r.render(scene!, camera)

        if (!readySent) {
          readySent = true
          setReady(true)
        }
      }

      stopLoop = () => {
        running = false
        if (raf) window.cancelAnimationFrame(raf)
        raf = 0
      }

      const startLoop = () => {
        if (running || cancelled || document.hidden) return
        running = true
        lastFrame = performance.now()
        raf = window.requestAnimationFrame(loop)
      }

      const onVisibilityChange = () => {
        if (document.hidden) stopLoop()
        else if (visible) startLoop()
      }
      document.addEventListener('visibilitychange', onVisibilityChange)
      cleanupFns.push(() => document.removeEventListener('visibilitychange', onVisibilityChange))

      let intersectionObserver: IntersectionObserver | null = null
      if (typeof IntersectionObserver !== 'undefined') {
        intersectionObserver = new IntersectionObserver(
          (entries) => {
            visible = Boolean(entries[0]?.isIntersecting)
            if (!visible) stopLoop()
            else startLoop()
          },
          { threshold: 0.01 },
        )
        intersectionObserver.observe(stageEl)
        cleanupFns.push(() => intersectionObserver?.disconnect())
      }

      startLoop()

      cleanupFns.push(() => {
        stopLoop()
        if (scene) disposeObject(scene)
        r.dispose()
      })
    }

    void init()

    return () => {
      cancelled = true
      stopLoop()
      cleanupFns.forEach((cleanup) => cleanup())
      cleanupFns.length = 0
      scene = null
    }
    // Scene is initialized once; live values flow through configRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, supported])

  /* ---------------- Derived physics ---------------- */

  const lunarFactor = lunarTidalFactor(distanceKm, mass, moonOn)
  const peakIndex = springTidalIndex(lunarFactor)
  const moonShare = moonOn ? 1 - solarTidalShare(lunarFactor) : 0
  const relMoon = relativeMoonlight(mass, distanceKm, reflectivity, moonOn)
  const june = daylightHours(45, tiltDeg)
  const december = daylightHours(45, -tiltDeg)
  const orbitDays = 27.3 * Math.pow(distanceKm / MOON_DISTANCE_KM, 1.5)

  const insights = buildInsights({
    moonOn,
    lunarFactor,
    peakIndex,
    relMoon,
    mass,
    distanceKm,
    tiltDeg,
    rotationHours,
    june,
    dec: december,
  })

  /* ---------------- Handlers ---------------- */

  const handleMoonToggle = (next: boolean) => {
    setMoonOn(next)
    setPreset(null)
    if (next && reflectivity < 0.4) setReflectivity(1)
    playTone(next ? 293.66 : 82, 0.7, 0.02)
  }

  const applyPreset = (key: PresetKey) => {
    const value = PRESETS[key]
    setMoonOn(value.moonPresent)
    setMass(value.moonMass)
    setDistanceKm(value.distanceKm)
    setTiltDeg(value.tiltDeg)
    setRotationHours(value.rotationHours)
    setReflectivity(value.moonPresent ? value.moonlight : 1)
    setPreset(key)
    playTone(349.23, 0.35, 0.015)
  }

  const resetAll = () => {
    setMoonOn(INITIAL.moonOn)
    setMass(INITIAL.mass)
    setDistanceKm(INITIAL.distanceKm)
    setTiltDeg(INITIAL.tiltDeg)
    setRotationHours(INITIAL.rotationHours)
    setReflectivity(INITIAL.reflectivity)
    setPreset('present')
  }

  const showFallback = !supported || failed || !ready
  const activePresetLabel = preset ? PRESETS[preset].label : 'Custom world'

  const sceneLabel = `3D orrery of your custom Earth: axial tilt ${tiltDeg.toFixed(
    1,
  )} degrees, day length ${rotationHours.toFixed(1)} hours, ${
    moonOn
      ? `a Moon of ${mass.toFixed(2)} lunar masses at ${formatInt(
          distanceKm,
        )} kilometres with ${Math.round(reflectivity * 100)} percent reflectivity`
      : 'no Moon'
  }. Peak tidal forcing is ${peakIndex.toFixed(2)} times today’s spring tide.`

  return (
    <SimFrame
      label="Planetary sandbox"
      actions={
        <button
          type="button"
          onClick={resetAll}
          className="icon-btn h-9 w-9"
          aria-label="Reset sandbox to present-day Earth"
          title="Reset to present-day Earth"
        >
          <RotateCcw size={14} strokeWidth={1.6} />
        </button>
      }
      footnote="Live 3D orrery · orbit size and spin speed compressed for viewing · tidal scaling assumes point masses and a fixed lunar phase (peak = spring) · use as an intuition pump, not a climate or orbital simulation."
    >
      <div className="grid lg:grid-cols-[1.25fr_0.75fr]">
        {/* Scene */}
        <div
          ref={stageRef}
          className="sim-canvas-wrap relative min-h-[400px] overflow-hidden border-b border-lunar/10 bg-[#03050c] sm:min-h-[480px] lg:min-h-[680px] lg:border-b-0 lg:border-r"
        >
          {showFallback && (
            <SandboxFallback
              moonOn={moonOn}
              mass={mass}
              distanceKm={distanceKm}
              tiltDeg={tiltDeg}
              rotationHours={rotationHours}
              reflectivity={reflectivity}
              reduceMotion={reduceMotion}
            />
          )}

          <canvas
            ref={canvasRef}
            role="img"
            aria-label={sceneLabel}
            className={cn(
              'pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-700',
              !showFallback ? 'opacity-100' : 'opacity-0',
            )}
          />

          {/* Top overlays */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-[5] flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
            <span className="mono rounded-full border border-lunar/12 bg-space/60 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-lunar/55 backdrop-blur-sm">
              Live orrery · orbit compressed
            </span>
            <span
              className={cn(
                'mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] backdrop-blur-sm',
                preset
                  ? 'border-cyan/25 bg-cyan/[0.07] text-cyan/90'
                  : 'border-violet-300/30 bg-violet-400/[0.1] text-violet-200/90',
              )}
            >
              {activePresetLabel}
            </span>
          </div>

          {/* Bottom overlays */}
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[5] flex flex-wrap items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-lunar/10 bg-space/60 px-2.5 py-1.5 backdrop-blur-sm">
              <span className="inline-flex items-center gap-1.5 text-[10px] text-lunar/60">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_8px_#67E8F9]" />
                Sunward light from the left
              </span>
              {moonOn && (
                <span className="inline-flex items-center gap-1.5 text-[10px] text-lunar/60">
                  <span className="h-1.5 w-1.5 rounded-full bg-lunar/60" />
                  Orbit ≈ {orbitDays.toFixed(1)} days
                </span>
              )}
            </div>
            <span className="mono rounded-full border border-lunar/12 bg-space/60 px-2.5 py-1 text-[9px] uppercase tracking-[0.14em] text-lunar/50 backdrop-blur-sm">
              {moonOn ? `${formatInt(distanceKm)} km · ${mass.toFixed(2)} M☾` : 'Solar-only system'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col gap-5 p-5 md:p-6">
          <div>
            <span className="note-label mb-2.5">Start from a world</span>
            <div className="flex flex-wrap gap-2">
              {PRESET_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="chip"
                  aria-pressed={preset === key}
                  onClick={() => applyPreset(key)}
                >
                  {PRESETS[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-lunar/10" aria-hidden="true" />

          <Toggle
            checked={moonOn}
            onChange={handleMoonToggle}
            label="Moon present"
            description="Turn your planet’s companion on or off."
          />

          <Range
            label="Moon’s mass"
            value={mass}
            min={0.25}
            max={2}
            step={0.05}
            onChange={(value) => {
              setPreset(null)
              setMass(value)
            }}
            display={`${mass.toFixed(2)} × Moon`}
            minLabel="0.25× (light)"
            maxLabel="2× (heavy)"
            disabled={!moonOn}
            hint="More massive moons raise stronger tides and reflect more sunlight — but only if they are present."
            valueText={`${mass.toFixed(2)} times the Moon’s mass`}
          />

          <Range
            label="Orbit distance"
            value={distanceKm}
            min={MOON_DISTANCE_MIN_KM}
            max={MOON_DISTANCE_MAX_KM}
            step={1000}
            onChange={(value) => {
              setPreset(null)
              setDistanceKm(value)
            }}
            display={`${formatInt(distanceKm)} km`}
            minLabel="300,000 km"
            maxLabel="550,000 km"
            disabled={!moonOn}
            hint="Tidal pull falls with the cube of distance; moonlight fades with the square."
            valueText={`${formatInt(distanceKm)} kilometres from Earth`}
          />

          <Range
            label="Axial tilt"
            value={tiltDeg}
            min={0}
            max={60}
            step={0.5}
            accent="#A78BFA"
            onChange={(value) => {
              setPreset(null)
              setTiltDeg(value)
            }}
            display={`${tiltDeg.toFixed(1)}°`}
            minLabel="0° upright"
            maxLabel="60° extreme"
            hint="Tilt decides how strongly each hemisphere leans toward the Sun through the year."
            valueText={`${tiltDeg.toFixed(1)} degrees`}
          />

          <Range
            label="Day length"
            value={rotationHours}
            min={6}
            max={48}
            step={0.5}
            accent="#FBBF24"
            onChange={(value) => {
              setPreset(null)
              setRotationHours(value)
            }}
            display={`${rotationHours.toFixed(1)} h`}
            minLabel="6 h (fast spin)"
            maxLabel="48 h (slow spin)"
            hint="Spin speed is illustrative: faster spin drives stronger Coriolis deflection and shorter days."
            valueText={`${rotationHours.toFixed(1)} hours per day`}
          />

          <Range
            label="Moon’s reflectivity"
            value={reflectivity}
            min={0.4}
            max={1.6}
            step={0.05}
            accent="#A78BFA"
            onChange={(value) => {
              setPreset(null)
              setReflectivity(value)
            }}
            display={`${reflectivity.toFixed(2)}×`}
            minLabel="Dim · 0.4×"
            maxLabel="Bright · 1.6×"
            disabled={!moonOn}
            hint="Changes how much sunlight the Moon bounces back — today’s Moon is the 1.00× baseline."
            valueText={`${reflectivity.toFixed(2)} times today’s lunar reflectivity`}
          />
        </div>
      </div>

      {/* Readouts + implications */}
      <div className="grid border-t border-lunar/10 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="border-b border-lunar/10 p-5 md:p-6 lg:border-b-0 lg:border-r">
          <span className="note-label">Your planet, in numbers</span>
          <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3 lg:grid-cols-2">
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">Lunar tidal force vs today</dt>
              <dd className="mono mt-1.5 text-[1.5rem] leading-none text-lunar">
                {moonOn ? lunarFactor.toFixed(2) : '0.00'}
                <span className="text-[0.9rem] text-lunar/50">×</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">
                Peak forcing vs today’s spring tide
              </dt>
              <dd className="mono mt-1.5 text-[1.5rem] leading-none text-cyan">
                {peakIndex.toFixed(2)}
                <span className="text-[0.9rem] text-cyan/55">×</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">
                Moon’s share of tidal forcing
              </dt>
              <dd className="mono mt-1.5 text-[1.5rem] leading-none text-lunar">
                {Math.round(moonShare * 100)}
                <span className="text-[0.9rem] text-lunar/50">%</span>
                <span className="ml-2 text-[10px] tracking-[0.06em] text-lunar/38">
                  Sun {Math.round((1 - moonShare) * 100)}%
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">Full-Moon light vs today</dt>
              <dd className="mono mt-1.5 text-[1.5rem] leading-none text-lunar">
                {moonOn ? relMoon.toFixed(2) : '0.00'}
                <span className="text-[0.9rem] text-lunar/50">×</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">June daylight at 45°N</dt>
              <dd className="mono mt-1.5 text-[1.5rem] leading-none text-lunar">
                {june.toFixed(1)}
                <span className="text-[0.9rem] text-lunar/50"> h</span>
                <span className="ml-2 text-[10px] tracking-[0.06em] text-lunar/38">
                  Dec {december.toFixed(1)} h
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] leading-snug text-lunar/45">Rotation rate vs today</dt>
              <dd className="mono mt-1.5 text-[1.5rem] leading-none text-lunar">
                {(24 / rotationHours).toFixed(2)}
                <span className="text-[0.9rem] text-lunar/50">×</span>
                <span className="ml-2 text-[10px] tracking-[0.06em] text-lunar/38">
                  {rotationHours.toFixed(1)} h day
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="p-5 md:p-6">
          <span className="note-label">What your world implies</span>
          <ul className="mt-4 space-y-3.5">
            {insights.map((insight, index) => (
              <li key={index} className="flex gap-3">
                <span
                  className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-cyan shadow-[0_0_8px_rgba(103,232,249,0.9)]"
                  aria-hidden="true"
                />
                <p className="text-[13px] leading-[1.7] text-lunar/64">{insight}</p>
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-lunar/10 pt-4 text-[11px] leading-relaxed text-lunar/38">
            Tidal numbers assume the Moon is at its spring-tide alignment. Real ocean tides also
            depend on basin shape, resonance and weather; tilt and spin effects listed here are
            first-order intuition, not predictions for a real planet.
          </p>
        </div>
      </div>
    </SimFrame>
  )
}

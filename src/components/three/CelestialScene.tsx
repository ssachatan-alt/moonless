import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useInView } from '../../hooks/useInView'
import { cn } from '../../lib/utils'
import { CelestialFallback } from './CelestialFallback'
import {
  createBurst,
  createEarth,
  createGalaxyBand,
  createMoon,
  createNebulae,
  createRenderer,
  createStarfield,
  disposeObject,
  loadPlanetTextures,
  supportsWebGL,
  type BurstHandle,
  type EarthHandle,
  type MoonHandle,
  type StarfieldHandle,
} from './sceneKit'

interface CelestialSceneProps {
  variant?: 'hero' | 'finale'
  moonPresent: boolean
  reduceMotion?: boolean
  className?: string
}

interface SceneLayout {
  earthX: number
  earthY: number
  earthRadius: number
  orbitRadius: number
  moonRadius: number
  narrow: boolean
}

/**
 * The cinematic Earth–Moon scene. Used full-bleed in the hero and finale.
 * WebGL is initialized lazily when the wrapper approaches the viewport,
 * paused when offscreen, and replaced by a CSS illustration without WebGL.
 */
export function CelestialScene({
  variant = 'hero',
  moonPresent,
  reduceMotion = false,
  className,
}: CelestialSceneProps) {
  const { ref: wrapperRef, inView } = useInView<HTMLDivElement>({ rootMargin: '260px 0px', once: true })
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [supported] = useState(() => supportsWebGL())
  const [failed, setFailed] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)

  const propsRef = useRef({ moonPresent, reduceMotion })
  propsRef.current = { moonPresent, reduceMotion }

  useEffect(() => {
    if (inView) setMounted(true)
  }, [inView])

  useEffect(() => {
    if (!mounted || !supported) return
    const wrapper = wrapperRef.current
    const canvas = canvasRef.current
    if (!wrapper || !canvas) return

    let cancelled = false
    let renderer: THREE.WebGLRenderer | null = null
    let scene: THREE.Scene | null = null
    let raf = 0
    let running = false
    let visible = true
    let readySent = false
    let stopLoop = () => {}
    const generatedTextures: THREE.Texture[] = []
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

      try {
        renderer = createRenderer(canvas!, variant === 'finale' ? 1.6 : 1.75)
      } catch {
        if (!cancelled) setFailed(true)
        return
      }

      const r = renderer
      const isFinale = variant === 'finale'
      scene = new THREE.Scene()

      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 240)
      camera.position.set(0, 0, 7.4)

      /* ---------- Lighting ---------- */
      const ambient = new THREE.AmbientLight(new THREE.Color('#243763'), 0.62)
      scene.add(ambient)

      const sunlight = new THREE.DirectionalLight(new THREE.Color('#fff2dd'), 3.55)
      sunlight.position.set(6, 3.4, 5)
      scene.add(sunlight)

      const rimLight = new THREE.DirectionalLight(new THREE.Color('#397bff'), 1.55)
      rimLight.position.set(-5, 0.8, -2.5)
      scene.add(rimLight)

      const moonLight = new THREE.PointLight(new THREE.Color('#cfe0ff'), 0, 18, 2)
      scene.add(moonLight)

      /* ---------- Deep sky ---------- */
      const stars: StarfieldHandle = createStarfield({
        count: isFinale ? 2200 : 2700,
        radiusMin: 14,
        radiusMax: 62,
        size: 1.05,
        opacity: 0.96,
        seed: 1337,
      })
      stars.setPixelRatio(r.getPixelRatio())
      scene.add(stars.points)

      const band = createGalaxyBand({ count: 2100, seed: 2024 })
      band.setPixelRatio(r.getPixelRatio())
      const bandGroup = new THREE.Group()
      bandGroup.add(band.points)
      bandGroup.rotation.set(1.02, 0.1, 0.42)
      bandGroup.position.set(0, 0, -46)
      scene.add(bandGroup)

      createNebulae().forEach((sprite) => {
        if (sprite.material.map) generatedTextures.push(sprite.material.map)
        scene!.add(sprite)
      })

      /* ---------- Earth, Moon, orbit ---------- */
      const earth: EarthHandle = createEarth(textures, 1, 76)
      earth.tilt.rotation.z = -0.36
      scene.add(earth.root)

      const moon: MoonHandle = createMoon(textures, 1, 44)
      if (moon.glowMaterial.map) generatedTextures.push(moon.glowMaterial.map)

      const burst: BurstHandle = createBurst()
      if (burst.material.map) generatedTextures.push(burst.material.map)
      scene.add(burst.sprite)

      const orbitPlane = new THREE.Group()
      orbitPlane.rotation.set(1.03, 0.05, 0)
      scene.add(orbitPlane)

      const orbitPoints: THREE.Vector3[] = []
      for (let i = 0; i < 160; i += 1) {
        const a = (i / 160) * Math.PI * 2
        orbitPoints.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0))
      }
      const orbitMaterial = new THREE.LineBasicMaterial({
        color: new THREE.Color('#93b7ff'),
        transparent: true,
        opacity: moonPresent ? 0.17 : 0.025,
        depthWrite: false,
      })
      const orbitLine = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(orbitPoints),
        orbitMaterial,
      )
      orbitPlane.add(orbitLine)

      const pivot = new THREE.Group()
      orbitPlane.add(pivot)
      pivot.add(moon.group)

      /* ---------- Responsive layout ---------- */
      const layout: SceneLayout = {
        earthX: 2.4,
        earthY: -0.1,
        earthRadius: 1.68,
        orbitRadius: 3.0,
        moonRadius: 0.43,
        narrow: false,
      }

      const applyLayout = () => {
        const width = Math.max(1, wrapper!.clientWidth)
        const height = Math.max(1, wrapper!.clientHeight)
        const aspect = width / height
        const narrow = width < 820 || aspect < 1.0

        if (narrow) {
          camera.fov = 42
          camera.position.z = isFinale ? 8.7 : 8.25
          layout.earthX = isFinale ? 0.72 : 0.66
          layout.earthY = isFinale ? -1.66 : -1.7
          layout.earthRadius = isFinale ? 1.38 : 1.3
          layout.orbitRadius = isFinale ? 2.15 : 1.95
          layout.moonRadius = 0.3
          layout.narrow = true
        } else {
          camera.fov = 38
          camera.position.z = isFinale ? 7.0 : 7.35
          const wide = aspect > 1.55
          layout.earthX = isFinale ? (wide ? 2.55 : 2.1) : wide ? 2.4 : 2.02
          layout.earthY = isFinale ? -0.55 : -0.08
          layout.earthRadius = isFinale ? 1.9 : 1.68
          layout.orbitRadius = isFinale ? 3.2 : 3.0
          layout.moonRadius = isFinale ? 0.46 : 0.43
          layout.narrow = false
        }

        camera.aspect = aspect
        camera.updateProjectionMatrix()

        earth.root.position.set(layout.earthX, layout.earthY, 0)
        earth.root.scale.setScalar(layout.earthRadius)
        orbitPlane.position.copy(earth.root.position)
        orbitLine.scale.setScalar(layout.orbitRadius)
        moon.group.position.set(layout.orbitRadius, 0, 0)
        moon.group.scale.setScalar(layout.moonRadius * 0.0001)
      }

      const resize = () => {
        const width = Math.max(1, wrapper!.clientWidth)
        const height = Math.max(1, wrapper!.clientHeight)
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, isFinale ? 1.6 : 1.75))
        r.setSize(width, height, false)
        stars.setPixelRatio(r.getPixelRatio())
        band.setPixelRatio(r.getPixelRatio())
        applyLayout()
      }

      resize()

      let resizeObserver: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(wrapper!)
      } else {
        window.addEventListener('resize', resize)
        cleanupFns.push(() => window.removeEventListener('resize', resize))
      }

      /* ---------- Pointer parallax ---------- */
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 }
      const onPointerMove = (event: PointerEvent) => {
        pointer.targetX = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
        pointer.targetY = -((event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1)
      }
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      cleanupFns.push(() => window.removeEventListener('pointermove', onPointerMove))

      /* ---------- Animation state ---------- */
      let angle = isFinale ? 2.45 : 2.25
      let moonFade = propsRef.current.moonPresent ? 1 : 0
      let prevPresent = propsRef.current.moonPresent
      const moonWorld = new THREE.Vector3()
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
        const props = propsRef.current
        const reduce = props.reduceMotion

        stars.update(time)
        band.update(time)

        if (props.moonPresent !== prevPresent) {
          if (!props.moonPresent) {
            moon.group.getWorldPosition(moonWorld)
            burst.sprite.position.copy(moonWorld)
            burst.trigger()
          } else {
            moon.group.getWorldPosition(moonWorld)
            burst.sprite.position.copy(moonWorld)
            burst.trigger()
          }
          prevPresent = props.moonPresent
        }

        const targetFade = props.moonPresent ? 1 : 0
        moonFade += (targetFade - moonFade) * (1 - Math.exp(-delta * (props.moonPresent ? 2.4 : 3.4)))
        if (moonFade < 0.002 && !props.moonPresent) moonFade = 0
        if (moonFade > 0.998 && props.moonPresent) moonFade = 1

        const earthRoot = earth.root
        earthRoot.position.set(layout.earthX, layout.earthY, 0)
        earthRoot.scale.setScalar(layout.earthRadius)
        orbitPlane.position.copy(earthRoot.position)
        orbitLine.scale.setScalar(layout.orbitRadius)

        if (!reduce) {
          earth.spin.rotation.y += delta * 0.058
          earth.clouds.rotation.y += delta * 0.078
          angle += delta * (isFinale ? 0.135 : 0.155)
        }
        pivot.rotation.z = angle

        moon.group.position.set(layout.orbitRadius, 0, 0)
        const moonScale = Math.max(0.0001, layout.moonRadius * moonFade)
        moon.group.scale.setScalar(moonScale)
        moon.group.visible = moonFade > 0.004
        moon.material.opacity = Math.min(1, moonFade * 1.2)
        moon.glowMaterial.opacity = 0.42 * moonFade

        orbitMaterial.opacity +=
          ((props.moonPresent ? 0.17 : 0.025) - orbitMaterial.opacity) * (1 - Math.exp(-delta * 2.6))

        moon.group.getWorldPosition(moonWorld)
        moonLight.position.copy(moonWorld)
        moonLight.intensity = moonFade * (isFinale ? 22 : 17)

        ambient.intensity +=
          ((props.moonPresent ? 0.64 : 0.58) - ambient.intensity) * (1 - Math.exp(-delta * 1.8))

        burst.update(delta)

        const parallax = reduce ? 0 : 1
        const ease = 1 - Math.exp(-delta * 2.2)
        pointer.x += (pointer.targetX * parallax - pointer.x) * ease
        pointer.y += (pointer.targetY * parallax - pointer.y) * ease
        camera.position.x = pointer.x * (layout.narrow ? 0.06 : 0.24)
        camera.position.y = pointer.y * (layout.narrow ? 0.04 : 0.14)
        camera.lookAt(0, 0, 0)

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
            if (visible) startLoop()
            else stopLoop()
          },
          { threshold: 0.01 },
        )
        intersectionObserver.observe(wrapper!)
        cleanupFns.push(() => intersectionObserver?.disconnect())
      }

      startLoop()

      cleanupFns.push(() => {
        resizeObserver?.disconnect()
        stopLoop()
        if (scene) disposeObject(scene)
        generatedTextures.forEach((texture) => texture.dispose())
        r.dispose()
      })
    }

    void init()

    return () => {
      cancelled = true
      stopLoop()
      cleanupFns.forEach((cleanup) => cleanup())
      cleanupFns.length = 0
      renderer = null
      scene = null
    }
    // wrapperRef and canvasRef are stable; variant defines the scene composition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, supported, variant])

  const fallbackVisible = !supported || failed || !ready

  return (
    <div
      ref={wrapperRef}
      role="img"
      aria-label={
        isFinaleLabel(variant)
      }
      className={cn('relative isolate h-full w-full overflow-hidden bg-[#03050b]', className)}
    >
      <div
        className={cn(
          'pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-out',
          fallbackVisible ? 'opacity-100' : 'opacity-0',
        )}
      >
        <CelestialFallback variant={variant} moonPresent={moonPresent} />
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-1000 ease-out',
          ready && supported && !failed ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  )
}

function isFinaleLabel(variant: 'hero' | 'finale'): string {
  if (variant === 'finale') {
    return 'Cinematic 3D view of Earth in a starfield, with the Moon nearby in orbit when present.'
  }
  return 'A rotating 3D Earth with its Moon orbiting nearby against an animated starfield.'
}

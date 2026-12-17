import * as THREE from 'three'
import earthDayUrl from '../../assets/planets/earth_day.jpg'
import earthSpecularUrl from '../../assets/planets/earth_specular.jpg'
import earthCloudsUrl from '../../assets/planets/earth_clouds.png'
import earthLightsUrl from '../../assets/planets/earth_lights.png'
import moonUrl from '../../assets/planets/moon.jpg'
import { seededRandom } from '../../lib/utils'

export interface PlanetTextures {
  day: THREE.Texture
  specular: THREE.Texture
  clouds: THREE.Texture
  lights: THREE.Texture
  moon: THREE.Texture
}

let texturesPromise: Promise<PlanetTextures> | null = null

function configureTexture(
  texture: THREE.Texture,
  colorSpace: THREE.ColorSpace,
  anisotropy = 4,
): THREE.Texture {
  texture.colorSpace = colorSpace
  texture.anisotropy = anisotropy
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.needsUpdate = true
  return texture
}

export function loadPlanetTextures(): Promise<PlanetTextures> {
  if (texturesPromise) return texturesPromise
  const loader = new THREE.TextureLoader()
  texturesPromise = Promise.all([
    loader.loadAsync(earthDayUrl),
    loader.loadAsync(earthSpecularUrl),
    loader.loadAsync(earthCloudsUrl),
    loader.loadAsync(earthLightsUrl),
    loader.loadAsync(moonUrl),
  ]).then(([day, specular, clouds, lights, moon]) => ({
    day: configureTexture(day, THREE.SRGBColorSpace),
    specular: configureTexture(specular, THREE.NoColorSpace),
    clouds: configureTexture(clouds, THREE.SRGBColorSpace),
    lights: configureTexture(lights, THREE.SRGBColorSpace),
    moon: configureTexture(moon, THREE.SRGBColorSpace),
  }))

  // Avoid permanently caching a rejected promise if a transient load fails.
  texturesPromise.catch(() => {
    texturesPromise = null
  })
  return texturesPromise
}

export function supportsWebGL(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')
    return Boolean(context)
  } catch {
    return false
  }
}

export function createRenderer(canvas: HTMLCanvasElement, maxDpr = 1.75): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  renderer.setClearColor(0x000000, 0)
  return renderer
}

/* ------------------------------------------------------------------ */
/* Starfields                                                          */
/* ------------------------------------------------------------------ */

interface StarfieldOptions {
  count?: number
  radiusMin?: number
  radiusMax?: number
  size?: number
  opacity?: number
  seed?: number
}

export interface StarfieldHandle {
  points: THREE.Points
  material: THREE.ShaderMaterial
  update: (time: number) => void
  setPixelRatio: (ratio: number) => void
}

const starVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float tw = 0.72 + 0.28 * sin(uTime * (0.55 + aPhase * 0.4) + aPhase * 11.0);
    vTwinkle = tw;
    vColor = aColor;
    float base = aSize * uSize * uPixelRatio * (42.0 / max(-mvPosition.z, 2.0));
    gl_PointSize = clamp(base, 1.0 * uPixelRatio, 8.0 * uPixelRatio);
  }
`

const starFragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;
  void main() {
    vec2 coord = gl_PointCoord - 0.5;
    float dist = length(coord);
    float core = smoothstep(0.5, 0.0, dist);
    float alpha = core * core * uOpacity * (0.55 + 0.45 * vTwinkle);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor * (0.9 + 0.35 * vTwinkle), alpha);
  }
`

const STAR_COLORS = ['#ffffff', '#d6e6ff', '#fff1da', '#b9d9ff', '#ffe2c2', '#c9c2ff']

function buildStars(
  positions: Float32Array,
  colors: Float32Array,
  sizes: Float32Array,
  phases: Float32Array,
  options: StarfieldOptions,
): StarfieldHandle {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uSize: { value: options.size ?? 1 },
      uOpacity: { value: options.opacity ?? 1 },
    },
    vertexShader: starVertexShader,
    fragmentShader: starFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })

  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = -10

  return {
    points,
    material,
    update: (time: number) => {
      material.uniforms.uTime.value = time
    },
    setPixelRatio: (ratio: number) => {
      material.uniforms.uPixelRatio.value = ratio
    },
  }
}

export function createStarfield({
  count = 2200,
  radiusMin = 15,
  radiusMax = 62,
  size = 1,
  opacity = 0.95,
  seed = 1337,
}: StarfieldOptions = {}): StarfieldHandle {
  const random = seededRandom(seed)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)
  const palette = STAR_COLORS.map((hex) => new THREE.Color(hex))
  const scratch = new THREE.Color()

  for (let i = 0; i < count; i += 1) {
    const u = random() * 2 - 1
    const theta = random() * Math.PI * 2
    const s = Math.sqrt(1 - u * u)
    const radius = radiusMin + random() * (radiusMax - radiusMin)
    positions[i * 3] = Math.cos(theta) * s * radius
    positions[i * 3 + 1] = u * radius
    positions[i * 3 + 2] = Math.sin(theta) * s * radius

    const base = palette[Math.floor(random() * palette.length)]
    scratch.copy(base).multiplyScalar(0.72 + random() * 0.4)
    colors[i * 3] = scratch.r
    colors[i * 3 + 1] = scratch.g
    colors[i * 3 + 2] = scratch.b

    sizes[i] = 0.4 + Math.pow(random(), 4.2) * 3.2
    phases[i] = random() * Math.PI * 2
  }

  return buildStars(positions, colors, sizes, phases, { size, opacity, seed })
}

export function createGalaxyBand({
  count = 1900,
  radius = 55,
  seed = 2024,
}: { count?: number; radius?: number; seed?: number } = {}): StarfieldHandle {
  const random = seededRandom(seed)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)
  const palette = ['#cfe0ff', '#a8c7ff', '#e8e2ff', '#ffe9d1', '#ffffff'].map(
    (hex) => new THREE.Color(hex),
  )
  const scratch = new THREE.Color()

  for (let i = 0; i < count; i += 1) {
    const theta = random() * Math.PI * 2
    const r = radius * (0.86 + random() * 0.28)
    // Box–Muller for a soft gaussian thickness.
    const g = Math.sqrt(-2 * Math.log(Math.max(random(), 0.0001))) * Math.cos(2 * Math.PI * random())
    positions[i * 3] = Math.cos(theta) * r
    positions[i * 3 + 1] = Math.sin(theta) * r
    positions[i * 3 + 2] = g * 4.2

    const base = palette[Math.floor(random() * palette.length)]
    scratch.copy(base).multiplyScalar(0.5 + random() * 0.5)
    colors[i * 3] = scratch.r
    colors[i * 3 + 1] = scratch.g
    colors[i * 3 + 2] = scratch.b

    sizes[i] = 0.35 + Math.pow(random(), 2.4) * 1.4
    phases[i] = random() * Math.PI * 2
  }

  return buildStars(positions, colors, sizes, phases, { size: 0.9, opacity: 0.62 })
}

/* ------------------------------------------------------------------ */
/* Procedural sprites                                                  */
/* ------------------------------------------------------------------ */

function hexToRgba(hex: string, alpha: number): string {
  const color = new THREE.Color(hex)
  const r = Math.round(color.r * 255)
  const g = Math.round(color.g * 255)
  const b = Math.round(color.b * 255)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function makeNebulaTexture(colorA: string, colorB: string, seed: number): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const random = seededRandom(seed)
    for (let i = 0; i < 16; i += 1) {
      const x = size * (0.2 + random() * 0.6)
      const y = size * (0.2 + random() * 0.6)
      const r = size * (0.16 + random() * 0.34)
      const color = i % 2 === 0 ? colorA : colorB
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
      gradient.addColorStop(0, hexToRgba(color, 0.28))
      gradient.addColorStop(0.45, hexToRgba(color, 0.08))
      gradient.addColorStop(1, hexToRgba(color, 0))
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, size, size)
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createNebulae(): THREE.Sprite[] {
  const definitions = [
    { colorA: '#5b3bd6', colorB: '#1f5bd8', pos: [-16, 7, -34] as const, scale: 34, opacity: 0.34, seed: 11 },
    { colorA: '#1d5fd0', colorB: '#67e8f9', pos: [15, -6, -38] as const, scale: 30, opacity: 0.22, seed: 23 },
    { colorA: '#8b5cf6', colorB: '#397bff', pos: [6, 11, -44] as const, scale: 38, opacity: 0.24, seed: 37 },
    { colorA: '#0ea5e9', colorB: '#4f46e5', pos: [-12, -10, -46] as const, scale: 28, opacity: 0.2, seed: 52 },
  ]

  return definitions.map((definition) => {
    const material = new THREE.SpriteMaterial({
      map: makeNebulaTexture(definition.colorA, definition.colorB, definition.seed),
      transparent: true,
      opacity: definition.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
    const sprite = new THREE.Sprite(material)
    sprite.position.set(definition.pos[0], definition.pos[1], definition.pos[2])
    sprite.scale.setScalar(definition.scale)
    sprite.renderOrder = -12
    return sprite
  })
}

export function createGlowTexture(): THREE.CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(225, 238, 255, 0.9)')
    gradient.addColorStop(0.18, 'rgba(190, 215, 255, 0.4)')
    gradient.addColorStop(0.5, 'rgba(120, 165, 255, 0.12)')
    gradient.addColorStop(1, 'rgba(60, 100, 255, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function createBurstTexture(): THREE.CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(255,255,255,0)')
    gradient.addColorStop(0.52, 'rgba(150, 210, 255, 0)')
    gradient.addColorStop(0.68, 'rgba(210, 235, 255, 0.85)')
    gradient.addColorStop(0.78, 'rgba(103, 232, 249, 0.3)')
    gradient.addColorStop(1, 'rgba(103, 232, 249, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/* ------------------------------------------------------------------ */
/* Earth                                                               */
/* ------------------------------------------------------------------ */

export interface EarthHandle {
  root: THREE.Group
  tilt: THREE.Group
  spin: THREE.Group
  earth: THREE.Mesh
  clouds: THREE.Mesh
  atmosphere: THREE.Mesh
  materials: THREE.Material[]
}

export function createEarth(
  textures: PlanetTextures,
  radius = 1.5,
  segments = 72,
): EarthHandle {
  const root = new THREE.Group()
  const tilt = new THREE.Group()
  const spin = new THREE.Group()
  root.add(tilt)
  tilt.add(spin)

  const earthMaterial = new THREE.MeshPhongMaterial({
    map: textures.day,
    specularMap: textures.specular,
    specular: new THREE.Color('#5c7fb5'),
    shininess: 20,
  })
  const earth = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, segments), earthMaterial)
  earth.rotation.y = 2.2
  spin.add(earth)

  const cloudMaterial = new THREE.MeshPhongMaterial({
    map: textures.clouds,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    blending: THREE.NormalBlending,
    specular: new THREE.Color('#223044'),
    shininess: 4,
  })
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.009, segments, segments),
    cloudMaterial,
  )
  clouds.rotation.y = 0.6
  spin.add(clouds)

  const atmosphereMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#4f8dff') },
      uIntensity: { value: 1.05 },
      uPower: { value: 2.6 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPower;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0), uPower);
        gl_FragColor = vec4(uColor * (0.75 + rim * 0.7), rim * uIntensity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    toneMapped: false,
  })
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.045, 48, 48),
    atmosphereMaterial,
  )
  tilt.add(atmosphere)

  return {
    root,
    tilt,
    spin,
    earth,
    clouds,
    atmosphere,
    materials: [earthMaterial, cloudMaterial, atmosphereMaterial],
  }
}

/* ------------------------------------------------------------------ */
/* Moon                                                                */
/* ------------------------------------------------------------------ */

export interface MoonHandle {
  group: THREE.Group
  mesh: THREE.Mesh
  glow: THREE.Sprite
  material: THREE.MeshStandardMaterial
  glowMaterial: THREE.SpriteMaterial
}

export function createMoon(
  textures: PlanetTextures,
  radius = 0.4,
  segments = 40,
): MoonHandle {
  const group = new THREE.Group()
  const material = new THREE.MeshStandardMaterial({
    map: textures.moon,
    roughness: 0.96,
    metalness: 0.0,
    emissive: new THREE.Color('#1c2538'),
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 1,
  })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, segments), material)
  mesh.rotation.y = -1.2
  group.add(mesh)

  const glowMaterial = new THREE.SpriteMaterial({
    map: createGlowTexture(),
    color: new THREE.Color('#b9d3ff'),
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  const glow = new THREE.Sprite(glowMaterial)
  glow.scale.setScalar(radius * 5.2)
  group.add(glow)

  return { group, mesh, glow, material, glowMaterial }
}

/* ------------------------------------------------------------------ */
/* Removal burst                                                       */
/* ------------------------------------------------------------------ */

export interface BurstHandle {
  sprite: THREE.Sprite
  material: THREE.SpriteMaterial
  trigger: () => void
  update: (delta: number) => void
}

export function createBurst(): BurstHandle {
  const material = new THREE.SpriteMaterial({
    map: createBurstTexture(),
    color: new THREE.Color('#cfe6ff'),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.visible = false
  sprite.renderOrder = 20
  let elapsed = 99

  return {
    sprite,
    material,
    trigger: () => {
      elapsed = 0
      sprite.visible = true
    },
    update: (delta: number) => {
      if (!sprite.visible) return
      elapsed += delta
      const progress = elapsed / 1.5
      if (progress >= 1) {
        sprite.visible = false
        material.opacity = 0
        return
      }
      const eased = 1 - Math.pow(1 - progress, 3)
      sprite.scale.setScalar(0.4 + eased * 5.8)
      material.opacity = Math.sin(Math.min(progress * 1.4, 1) * Math.PI) * 0.9
    },
  }
}

/* ------------------------------------------------------------------ */
/* Utilities                                                           */
/* ------------------------------------------------------------------ */

export function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (mesh.geometry) {
      mesh.geometry.dispose()
    }
    const material = (object as THREE.Mesh).material
    if (Array.isArray(material)) {
      material.forEach((item) => item.dispose())
    } else if (material) {
      material.dispose()
    }
  })
}

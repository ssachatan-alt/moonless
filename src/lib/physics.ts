import { clamp, degToRad } from './utils'

/**
 * Simplified planetary-science models used by the interactive chapters.
 * Every model is deliberately labelled as illustrative in the interface.
 */

export const MOON_MASS_KG = 7.342e22
export const SUN_MASS_KG = 1.98847e30
export const MOON_DISTANCE_KM = 384_400
export const MOON_DISTANCE_MIN_KM = 300_000
export const MOON_DISTANCE_MAX_KM = 550_000
export const SUN_DISTANCE_KM = 149_600_000
export const EARTH_RADIUS_KM = 6371
export const CURRENT_OBLIQUITY_DEG = 23.44

/**
 * The Moon's tide-generating force compared with the Sun's.
 * Tidal force scales as mass / distance^3.
 *
 * (M_moon / M_sun) * (d_sun / d_moon)^3 ~= 2.17
 * NASA describes the Sun's tide-generating force as "a little less than
 * half of the Moon's", which matches this calculation.
 */
export const LUNAR_TO_SOLAR_TIDAL_RATIO =
  (MOON_MASS_KG / SUN_MASS_KG) * Math.pow(SUN_DISTANCE_KM / MOON_DISTANCE_KM, 3)

/** Relative lunar tidal forcing, with today's Moon equal to 1. */
export function lunarTidalFactor(
  distanceKm: number,
  massMoons = 1,
  moonPresent = true,
): number {
  if (!moonPresent) return 0
  return massMoons * Math.pow(MOON_DISTANCE_KM / distanceKm, 3)
}

/** Peak spring-tide forcing relative to a present-day spring tide. */
export function springTidalIndex(lunarFactor: number): number {
  const lunar = LUNAR_TO_SOLAR_TIDAL_RATIO * lunarFactor
  return (lunar + 1) / (LUNAR_TO_SOLAR_TIDAL_RATIO + 1)
}

/**
 * Combined idealised tide amplitude at a given lunar phase, relative to
 * today's spring tide. New and full Moon (phase 0, 0.5) add; quarters subtract.
 */
export function tidalEnvelope(lunarFactor: number, phase: number): number {
  const base = LUNAR_TO_SOLAR_TIDAL_RATIO + 1
  const lunarAmp = (LUNAR_TO_SOLAR_TIDAL_RATIO * lunarFactor) / base
  const solarAmp = 1 / base
  return Math.sqrt(
    lunarAmp * lunarAmp +
      solarAmp * solarAmp +
      2 * lunarAmp * solarAmp * Math.cos(4 * Math.PI * phase),
  )
}

/** Average combined tidal forcing over a lunar month, relative to today. */
export function averageTidalIndex(lunarFactor: number): number {
  const lunar = LUNAR_TO_SOLAR_TIDAL_RATIO * lunarFactor
  return Math.hypot(lunar, 1) / Math.hypot(LUNAR_TO_SOLAR_TIDAL_RATIO, 1)
}

/** The Sun's share of the combined tide-generating force. */
export function solarTidalShare(lunarFactor: number): number {
  const lunar = LUNAR_TO_SOLAR_TIDAL_RATIO * lunarFactor
  return 1 / (lunar + 1)
}

/** Relative full-Moon illumination at Earth (mass^(2/3) / distance^2). */
export function relativeMoonlight(
  massMoons: number,
  distanceKm: number,
  visibility = 1,
  moonPresent = true,
): number {
  if (!moonPresent || massMoons <= 0) return 0
  return (
    visibility *
    Math.pow(Math.cbrt(massMoons), 2) *
    Math.pow(MOON_DISTANCE_KM / distanceKm, 2)
  )
}

/** Illuminated fraction of the Moon's Earth-facing disk. Phase 0 = new, 0.5 = full. */
export function moonIllumination(phase: number): number {
  const normalized = ((phase % 1) + 1) % 1
  return (1 - Math.cos(2 * Math.PI * normalized)) / 2
}

export function moonPhaseName(phase: number): string {
  const normalized = ((phase % 1) + 1) % 1
  const names = [
    'New Moon',
    'Waxing Crescent',
    'First Quarter',
    'Waxing Gibbous',
    'Full Moon',
    'Waning Gibbous',
    'Last Quarter',
    'Waning Crescent',
  ]
  const index = Math.round(normalized * 8) % 8
  return names[index]
}

/** Spring tides occur near new and full Moon. Returns 0 (neap) to 1 (spring). */
export function springTideStrength(phase: number): number {
  return Math.abs(Math.cos(2 * Math.PI * phase))
}

/** Approximate daylight hours at a latitude for a given solar declination. */
export function daylightHours(latitudeDeg: number, declinationDeg: number): number {
  const lat = degToRad(latitudeDeg)
  const dec = degToRad(declinationDeg)
  const cosHourAngle = -Math.tan(lat) * Math.tan(dec)
  if (cosHourAngle <= -1) return 24
  if (cosHourAngle >= 1) return 0
  const hourAngle = Math.acos(cosHourAngle)
  return (2 * hourAngle * 12) / Math.PI
}

/** Solar elevation at local noon. */
export function solarNoonElevation(latitudeDeg: number, declinationDeg: number): number {
  return 90 - Math.abs(latitudeDeg - declinationDeg)
}

/** Relative noon insolation on a horizontal surface (0 to 1). */
export function noonInsolation(latitudeDeg: number, declinationDeg: number): number {
  const elevation = solarNoonElevation(latitudeDeg, declinationDeg)
  if (elevation <= 0) return 0
  return Math.sin(degToRad(clamp(elevation, 0, 90)))
}

/**
 * Approximate day length through geological time, with the Moon present.
 * Anchor points: a rough Hadean estimate (~6 h), the well-studied
 * ~620 Ma tidal record (21.9 h), today (24 h), and a projection for
 * +250 Myr based on the modern ~1.7 ms/century tidal braking rate.
 *
 * The early-Earth value is an estimate, not a measurement. The chart is
 * labelled "approximate" in the interface.
 */
const DAY_LENGTH_ANCHORS = [
  { t: -4500, h: 6.0 },
  { t: -620, h: 21.9 },
  { t: 0, h: 24.0 },
  { t: 250, h: 25.2 },
] as const

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t
  const t3 = t2 * t
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  )
}

export function dayLengthWithMoon(myr: number): number {
  const x = clamp(myr, -4500, 250)
  const a = DAY_LENGTH_ANCHORS
  if (x <= a[0].t) return a[0].h
  if (x >= a[a.length - 1].t) return a[a.length - 1].h

  let i = 0
  for (let j = 0; j < a.length - 1; j += 1) {
    if (x >= a[j].t && x <= a[j + 1].t) {
      i = j
      break
    }
  }

  const p0 = a[Math.max(0, i - 1)].h
  const p1 = a[i].h
  const p2 = a[i + 1].h
  const p3 = a[Math.min(a.length - 1, i + 2)].h
  const localT = (x - a[i].t) / (a[i + 1].t - a[i].t)
  return catmullRom(p0, p1, p2, p3, localT)
}

/**
 * If the Moon vanished today, the Sun's much weaker tides would continue to
 * slow Earth. This schematic only communicates "far slower"; it is not a
 * quantitative prediction.
 */
export function dayLengthIfMoonRemovedToday(myr: number): number {
  if (myr <= 0) return dayLengthWithMoon(myr)
  return 24 + 0.12 * (myr / 250)
}

export type DayLengthScenario = 'present' | 'removed' | 'never'

export function dayLengthForScenario(
  myr: number,
  scenario: DayLengthScenario,
): number | null {
  if (scenario === 'never') return null
  if (scenario === 'removed') return dayLengthIfMoonRemovedToday(myr)
  return dayLengthWithMoon(myr)
}

/** Relative visual rotation speed for a day-length model (time-lapse). */
export function rotationSpeedForDay(dayHours: number): number {
  return clamp(0.9 * (24 / Math.max(dayHours, 1)), 0.22, 1.8)
}

/** Convert an orbit distance in km to a compressed scene radius. */
export function compressedOrbitRadius(distanceKm: number): number {
  return 3.3 + ((distanceKm - MOON_DISTANCE_MIN_KM) / (MOON_DISTANCE_MAX_KM - MOON_DISTANCE_MIN_KM)) * 1.9
}

/** Moon radius in scene units, given a mass in Moon masses. */
export function compressedMoonRadius(massMoons: number): number {
  return clamp(0.34 * Math.cbrt(Math.max(massMoons, 0)), 0.11, 0.52)
}

/** Visual Moon orbit rate, following Kepler's third law (a^-3/2). */
export function visualOrbitSpeed(radius: number): number {
  return 0.12 * Math.pow(3.94 / Math.max(radius, 0.1), 1.5)
}

export interface ChapterMeta {
  id: string
  number: string
  nav: string
  title: string
  short: string
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'beginning',
    number: '01',
    nav: 'The Beginning',
    title: 'The Beginning',
    short: 'A thought experiment begins',
  },
  {
    id: 'oceans',
    number: '02',
    nav: 'The Oceans',
    title: 'The Oceans',
    short: 'Tides without the Moon',
  },
  {
    id: 'night',
    number: '03',
    nav: 'A Darker Night',
    title: 'A Darker Night',
    short: 'Moonlight, darkness, and the sky',
  },
  {
    id: 'tilt',
    number: '04',
    nav: "Earth's Wobble",
    title: "Earth's Wobble",
    short: 'The long-term stabilizer',
  },
  {
    id: 'time',
    number: '05',
    nav: 'The Length of a Day',
    title: 'The Length of a Day',
    short: 'Tidal braking and deep time',
  },
  {
    id: 'life',
    number: '06',
    nav: 'Life Without the Moon',
    title: 'Life Without the Moon',
    short: 'An interconnected night',
  },
  {
    id: 'sandbox',
    number: '07',
    nav: 'Build Your Own Earth',
    title: 'Build Your Own Earth',
    short: 'A planetary sandbox',
  },
  {
    id: 'quiz',
    number: '08',
    nav: 'Test Your Knowledge',
    title: 'Test Your Knowledge',
    short: 'Five questions, no sign-up',
  },
  {
    id: 'finale',
    number: '∞',
    nav: 'Bring It Back',
    title: 'Bring It Back',
    short: 'Return to the Moon',
  },
]

export const SITE_URL = 'https://moonless.vercel.app/'

export const SHARE_TEXT =
  'One moon. One planet. A completely different world. Explore what Earth would be like without the Moon.'

export const PRESETS = {
  present: {
    label: 'Present-day Earth',
    moonPresent: true,
    distanceKm: 384_400,
    moonMass: 1,
    tiltDeg: 23.44,
    rotationHours: 24,
    moonlight: 1,
  },
  moonless: {
    label: 'Moonless Earth',
    moonPresent: false,
    distanceKm: 384_400,
    moonMass: 1,
    tiltDeg: 23.44,
    rotationHours: 24,
    moonlight: 0,
  },
  close: {
    label: 'A closer Moon',
    moonPresent: true,
    distanceKm: 300_000,
    moonMass: 1,
    tiltDeg: 23.44,
    rotationHours: 24,
    moonlight: 1,
  },
  distant: {
    label: 'A distant Moon',
    moonPresent: true,
    distanceKm: 550_000,
    moonMass: 1,
    tiltDeg: 23.44,
    rotationHours: 24,
    moonlight: 0.45,
  },
  tilted: {
    label: 'A highly tilted axis',
    moonPresent: true,
    distanceKm: 384_400,
    moonMass: 1,
    tiltDeg: 45,
    rotationHours: 24,
    moonlight: 1,
  },
} as const

export type PresetKey = keyof typeof PRESETS

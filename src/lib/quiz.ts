export interface QuizQuestion {
  id: string
  question: string
  context: string
  options: string[]
  correct: number
  explanation: string
  source: string
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'tides',
    question: 'Would ocean tides completely disappear?',
    context: 'Imagine the Moon is gone at midnight. What happens at the coast?',
    options: [
      'Yes — tides are caused only by the Moon.',
      'No — the Sun would still raise tides, but they would be weaker.',
      'Only the high tides would disappear.',
      'Tides would stop for one day, then return.',
    ],
    correct: 1,
    explanation:
      'The Sun is always raising tides. Its tide-generating force is a little less than half the Moon\u2019s, so a Moonless Earth would still have tides — but the strong spring–neap pattern tied to lunar phases would be gone, and typical tidal forcing would be much smaller.',
    source: 'NASA Science — Tides',
  },
  {
    id: 'rotation',
    question: 'Would Earth immediately stop rotating?',
    context: 'No Moon, no tidal braking. Does the planet freeze in place?',
    options: [
      'Yes — the Moon is what keeps Earth spinning.',
      'No — Earth\u2019s rotation would barely change overnight.',
      'It would spin backward.',
      'Only the oceans would stop moving.',
    ],
    correct: 1,
    explanation:
      'Earth\u2019s spin is its own angular momentum. The Moon\u2019s tidal braking is incredibly gradual — the day lengthens by about 1.7 milliseconds per century. Removing the Moon would not stop or instantly shorten today\u2019s 24-hour day.',
    source: 'NASA Science — Tidal Locking; Stephenson et al. 2016',
  },
  {
    id: 'eclipses',
    question: 'Would solar eclipses still happen as we know them?',
    context: 'The Moon occasionally covers the Sun almost exactly.',
    options: [
      'Yes — the Sun would still eclipse itself.',
      'Yes — Earth\u2019s shadow would create them.',
      'No — without the Moon, there is no solar eclipse.',
      'Only at midnight.',
    ],
    correct: 2,
    explanation:
      'A solar eclipse happens when the Moon passes between Earth and the Sun and its shadow falls on Earth. No Moon, no solar eclipse. The Moon\u2019s fortunate size–distance coincidence — it appears about as wide as the Sun — is part of what makes total solar eclipses so special.',
    source: 'NASA Science — Solar Eclipses',
  },
  {
    id: 'nights',
    question: 'Would nights become darker?',
    context: 'Think about a clear night far from city lights.',
    options: [
      'Yes — especially around the phase of the new Moon.',
      'No — moonlight is too faint to notice.',
      'Only in the Southern Hemisphere.',
      'Nights would be brighter without the Moon.',
    ],
    correct: 0,
    explanation:
      'Moonlight is reflected sunlight, and a full Moon can cast shadows, but it is still extremely faint compared with day. Without it, the night sky would reveal many more stars and the Milky Way would be easier to see. Darker nights would also change cues used by nocturnal animals.',
    source: 'NASA Science — Moonlight',
  },
  {
    id: 'tilt',
    question: 'Would Earth\u2019s axial tilt instantly change?',
    context: 'The Moon helps keep Earth\u2019s axis steady. How fast?',
    options: [
      'Yes — the tilt would change within a week.',
      'No — any change would unfold over millions of years.',
      'The tilt would immediately become 0°.',
      'The Moon has no effect on Earth\u2019s tilt.',
    ],
    correct: 1,
    explanation:
      'The Moon\u2019s gravitational torque helps stabilize Earth\u2019s obliquity. Without it, Earth\u2019s tilt could wander chaotically over geological timescales — possibly from near 0° to about 85° in some simulations — but nothing dramatic would happen overnight. The Moon is a long-term climate stabilizer, not a prop holding the axis up.',
    source: 'Laskar, Joutel & Robutel 1993 — Nature',
  },
]

export function scoreVerdict(score: number): { title: string; text: string } {
  if (score === 5) {
    return {
      title: 'Lunar laureate',
      text: 'You separated immediate effects from deep-time consequences — exactly how planetary scientists think.',
    }
  }
  if (score === 4) {
    return {
      title: 'Tidal thinker',
      text: 'A strong grasp of the Moon\u2019s quiet influence. One more orbit and you\u2019ll have the whole picture.',
    }
  }
  if (score === 3) {
    return {
      title: 'Orbital apprentice',
      text: 'You have the big ideas. The details are where this story gets really interesting.',
    }
  }
  return {
    title: 'Curious cadet',
    text: 'The best thing about a thought experiment is that you can run it again. Try the chapters, then return.',
  }
}

export interface Source {
  id: string
  title: string
  publisher: string
  year: string
  url: string
  supports: string
  category: 'Tides' | 'Moonlight' | 'Obliquity' | 'Rotation' | 'Life' | 'Moon' | 'Eclipses'
}

export const SOURCES: Source[] = [
  {
    id: 'nasa-moon-facts',
    title: "Moon Facts",
    publisher: 'NASA Science',
    year: '2026',
    url: 'https://science.nasa.gov/moon/facts/',
    supports: 'Lunar distance, formation, synchronous rotation, and the Moon\u2019s slow drift away from Earth.',
    category: 'Moon',
  },
  {
    id: 'nasa-tides',
    title: 'Tides',
    publisher: 'NASA Science',
    year: '2026',
    url: 'https://science.nasa.gov/moon/tides/',
    supports:
      'The two tidal bulges, the Sun\u2019s tide-generating force (a little less than half the Moon\u2019s), spring and neap tides, and the ~50-minute lunar day.',
    category: 'Tides',
  },
  {
    id: 'nasa-tidal-locking',
    title: 'Tidal Locking',
    publisher: 'NASA Science',
    year: '2026',
    url: 'https://science.nasa.gov/moon/tidal-locking/',
    supports: 'Tidal friction, the Moon receding at roughly 4 cm per year, and the associated slowing of Earth\u2019s rotation.',
    category: 'Rotation',
  },
  {
    id: 'nasa-moonlight',
    title: 'Moonlight',
    publisher: 'NASA Science',
    year: '2026',
    url: 'https://science.nasa.gov/moon/moonlight/',
    supports: 'Moonlight as reflected sunlight, the Moon\u2019s low albedo, and the relationship between phases and illumination.',
    category: 'Moonlight',
  },
  {
    id: 'nasa-moon-formation',
    title: 'Moon Formation',
    publisher: 'NASA Science',
    year: '2026',
    url: 'https://science.nasa.gov/moon/formation/',
    supports: 'The giant-impact origin of the Moon roughly 4.5 billion years ago.',
    category: 'Moon',
  },
  {
    id: 'noaa-tides',
    title: 'What are tides?',
    publisher: 'NOAA National Ocean Service',
    year: '2026',
    url: 'https://oceanservice.noaa.gov/facts/tides.html',
    supports: 'The basic causes of tides and the roles of the Moon and Sun.',
    category: 'Tides',
  },
  {
    id: 'noaa-tutorial',
    title: 'Tides and Water Levels',
    publisher: 'NOAA National Ocean Service',
    year: '2026',
    url: 'https://oceanservice.noaa.gov/education/tutorial_tides/',
    supports: 'Tidal bulges, tidal cycles, and the ways local geography shapes real coastal tides.',
    category: 'Tides',
  },
  {
    id: 'laskar-1993',
    title: "Stabilization of the Earth's obliquity by the Moon",
    publisher: 'J. Laskar, F. Joutel & P. Robutel — Nature',
    year: '1993',
    url: 'https://doi.org/10.1038/361615a0',
    supports:
      'Without the Moon, Earth\u2019s obliquity would occupy a chaotic zone extending from nearly 0° to about 85° over very long timescales.',
    category: 'Obliquity',
  },
  {
    id: 'williams-2000',
    title: "Geological constraints on the Precambrian history of Earth's rotation and the Moon's orbit",
    publisher: 'George E. Williams — Reviews of Geophysics',
    year: '2000',
    url: 'https://doi.org/10.1029/1999RG900016',
    supports: 'Tidal rhythmites indicating a ~21.9-hour day about 620 million years ago.',
    category: 'Rotation',
  },
  {
    id: 'stephenson-2016',
    title: "Measurement of the Earth's rotation: 720 BC to AD 2015",
    publisher: 'F. R. Stephenson, L. V. Morrison & C. Y. Hohenkerk — Proceedings of the Royal Society A',
    year: '2016',
    url: 'https://doi.org/10.1098/rspa.2016.0404',
    supports: 'The historical average lengthening of the day by about 1.7 milliseconds per century.',
    category: 'Rotation',
  },
  {
    id: 'nasa-milankovitch',
    title: 'Milankovitch (Orbital) Cycles and Their Role in Earth\u2019s Climate',
    publisher: 'NASA Earth Observatory',
    year: '2020',
    url: 'https://earthobservatory.nasa.gov/features/Milankovitch',
    supports: 'How obliquity, precession, and orbital shape influence the distribution of sunlight and long-term climate.',
    category: 'Obliquity',
  },
  {
    id: 'nasa-eclipses',
    title: 'Solar Eclipses',
    publisher: 'NASA Science',
    year: '2026',
    url: 'https://science.nasa.gov/eclipses/',
    supports: 'Why solar eclipses depend on the Moon\u2019s size and its alignment between Earth and the Sun.',
    category: 'Eclipses',
  },
  {
    id: 'dacke-2013',
    title: 'Dung beetles use the Milky Way for orientation',
    publisher: 'M. Dacke et al. — Current Biology',
    year: '2013',
    url: 'https://doi.org/10.1016/j.cub.2012.12.034',
    supports: 'An example of a nocturnal animal using celestial cues when the Moon is absent.',
    category: 'Life',
  },
  {
    id: 'noaa-coral',
    title: 'Coral Reef Ecosystems',
    publisher: 'NOAA',
    year: '2026',
    url: 'https://www.noaa.gov/education/resource-collections/ocean-coasts/coral-reef-ecosystems',
    supports: 'Coral biology, reef ecosystems, and the environmental cues that shape coral reproduction.',
    category: 'Life',
  },
  {
    id: 'noaa-grunion',
    title: 'California Grunion',
    publisher: 'NOAA Fisheries',
    year: '2026',
    url: 'https://www.fisheries.noaa.gov/species/california-grunion',
    supports: 'Grunion spawning runs timed to the highest spring tides at night, and eggs incubating in sand until the next spring tides.',
    category: 'Life',
  },
  {
    id: 'noaa-sea-turtles',
    title: 'Sea Turtles',
    publisher: 'NOAA Fisheries',
    year: '2026',
    url: 'https://www.fisheries.noaa.gov/sea-turtles',
    supports: 'Sea turtle life history, coastal habitats, and the sensory challenges hatchlings face at night.',
    category: 'Life',
  },
]

export const SCOPE_NOTES = [
  {
    title: 'Immediate',
    text: 'If the Moon vanished tonight, Earth would keep spinning at essentially the same rate, its tilt would stay near 23.4°, and the Sun would still raise tides. The most noticeable change would be a darker night sky and a Moonless calendar of tides.',
  },
  {
    title: 'Long-term',
    text: 'Over millions of years, the Moon\u2019s stabilizing torque on Earth\u2019s axial tilt would be gone, and lunar tidal braking would stop. Both effects are slow. They are not switches that flip overnight.',
  },
  {
    title: 'Hypothetical',
    text: 'An Earth that never formed a Moon is a different thought experiment. Its formation, spin, and climate history could have unfolded very differently. The site labels those scenarios clearly and avoids pretending we know the exact outcome.',
  },
  {
    title: 'Simplified models',
    text: 'The simulations use point-mass tidal scaling (mass / distance³), spherical-planet approximations, and exaggerated visuals. Real tides depend on ocean-basin geometry, resonance, weather, and the solid Earth. Real obliquity evolution depends on the full orbital system.',
  },
]

export const IMAGE_CREDITS =
  'Earth day, cloud, night-lights, specular, and Moon textures: NASA imagery distributed with the three.js examples (public domain). Visualizations, illustrations, and code: original work for MOONLESS.'

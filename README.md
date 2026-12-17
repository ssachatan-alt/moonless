# MOONLESS — What If Earth Had No Moon?

An interactive science field guide to a world without the Moon. Remove the Moon, then watch what changes overnight — darker nights, weaker solar-only tides — and what would unfold only across millions of years: a wobbling axial tilt, a faster-spinning planet, shorter days, and a living world that lost a familiar clock.

Built for the **Hack Club Explorables Challenge** as a static, open web page with no accounts, no tracking, no backend, and no paid APIs.

**Live site:** <https://moonless.vercel.app/>

---

## What's inside

| #   | Chapter                          | What you can do                                                                                                                                       |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | **The Beginning**                | A live 3D Earth–Moon scene. Press **Remove the Moon** and watch it burst into a ring of debris (and bring it back again).                            |
| 02  | **The Oceans**                   | Toggle the Moon, drag its distance from 300,000–550,000 km, and scrub through a lunar month to compare spring tides, neap tides and solar-only tides. |
| 03  | **A Darker Night**               | Drag a split-screen divider across a moonlit lake to compare a night with the Moon against a Moonless night, and dim the moonlight yourself.         |
| 04  | **Earth's Wobble**               | Tilt Earth from 0°–85° and see what happens to daylight at 45°N — plus the long-term story of how the Moon stabilises Earth's axial tilt.             |
| 05  | **The Length of a Day**          | Scrub through 4.5 billion years of Earth history, switch between "with Moon" and "Moon removed today", and see how tidal braking sets the pace.        |
| 06  | **Life Without the Moon**        | Explore a stylised coastal night scene and tap five species — corals, zooplankton, grunion, sea turtle hatchlings and dung beetles.                   |
| 07  | **Build Your Own Earth**         | A live 3D orrery with five levers (moon mass, distance, axial tilt, day length, reflectivity) and presets, with tidal and daylight readouts.          |
| 08  | **Test Your Knowledge**          | Five multiple-choice questions with instant explanations, source notes and chapter links, then a score ring and answer review.                        |
| ∞   | **Bring It Back**                | A cinematic finale to restore the Moon, replay the journey, share the guide, and read the method notes, references and image credits.                  |

Small extras: scroll progress bar, chapter rail, full-screen simulations, ambient audio (off by default), a discreet command-menu overlay, keyboard shortcuts, reduced-motion support, and two Easter eggs — try typing `moon` anywhere, or press **Make a wish** in the footer.

---

## Science & honesty

The guide tries to be clear about what is measured, what is modelled, and what is informed speculation.

- **Well-measured today:** the Moon is about 384,400 km away and receding a few centimetres per year; Earth's day lengthens by roughly 1.7 milliseconds per century; the Sun's tide-generating force is a little less than half the Moon's; Earth's axial tilt oscillates between about 22.0° and 24.6° today.
- **Deep-time reconstructions:** about 620 million years ago a day was roughly 21.9 hours long (tidal rhythmite records); without the Moon's stabilising torque, long-term axial-tilt models (Laskar et al., 1993) show Earth's obliquity could wander chaotically over tens of degrees over millions of years.
- **Simplified scaling models:** the sandbox and chapter simulations use point-mass tidal scaling (force ∝ mass ÷ distance³), inverse-square moonlight scaling, and a standard daylight-hours formula. Tidal values are relative to today's spring tide; real ocean tides also depend on basin shape, resonance and weather.
- **Informed inference:** ecosystem outcomes on a Moonless Earth are reasoned from present-day behaviour — never presented as observed fact. Each species carries its own confidence label.
- **Explicitly unknown:** a "never had a Moon" scenario shows *uncharted* rather than inventing a day-length curve across deep time.

The full reference list (16 sources, filterable by topic) lives in the finale under **Method & sources** and is defined in [`src/lib/references.ts`](src/lib/references.ts).

---

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vite.dev/)
- [Tailwind CSS 3](https://tailwindcss.com/) with a custom space/lunar/earth/aurora palette and editorial typography
- [Motion](https://motion.dev/) for entrance reveals and overlays
- [Three.js](https://threejs.org/) for the hero, finale and sandbox orrery (lazy-loaded)
- Canvas 2D for the chapter simulations, including a tiny per-pixel software sphere renderer that maps NASA textures onto globes with real lunar phases ([`src/lib/canvasEarth.ts`](src/lib/canvasEarth.ts))
- [Lucide](https://lucide.dev/) icons
- Fonts: Fraunces (display), Instrument Sans (body), IBM Plex Mono (labels), loaded via Google Fonts

No WebGL? The hero, finale and sandbox fall back to lightweight 2D starfields and software-rendered planets. Prefer less motion? The site honours `prefers-reduced-motion` and pauses animations when off-screen or when the tab is hidden.

---

## Getting started

Requires Node.js 20.19+ or 22.12+ (developed on Node 24).

```bash
npm install
npm run dev       # start the local dev server
npm run build     # type-check and build for production (dist/)
npm run preview   # preview the production build locally
npm run lint      # optional: Oxlint
```

### Deploying to Vercel

The repository is ready to import into Vercel with zero configuration:

1. Push the project to a Git repository.
2. In Vercel, choose **Add New → Project** and import the repo.
3. Keep the detected settings: **Framework Preset: Vite**, **Build Command: `npm run build`**, **Output Directory: `dist`**.
4. Deploy.

`vercel.json` adds long-lived caching for hashed assets and clean URLs. If you host the site at a different domain, update `SITE_URL` in [`src/lib/constants.ts`](src/lib/constants.ts) and the canonical/Open Graph URLs in [`index.html`](index.html).

---

## Project structure

```
public/
  favicon.svg            Custom crescent-Earth mark
  og.png                 1200 × 630 social preview
  apple-touch-icon.png   180 × 180 home-screen icon
  site.webmanifest       PWA metadata
src/
  App.tsx                Lazy-loaded chapter composition + chrome
  context/AppContext.tsx Global Moon state, audio, toasts, meteor shower, Easter eggs
  lib/
    physics.ts           Tidal, moonlight, daylight and day-length scaling models
    constants.ts         Chapter index, presets, share text
    references.ts        Annotated sources, scope notes, image credits
    quiz.ts              Quiz questions and score verdicts
    canvasEarth.ts       2D software renderer for Earth and lunar phases
    utils.ts             Small helpers (clamp, formatting, seeded random, clipboard)
  hooks/                 useCanvasScene, useInView, useFullscreen, useAmbientAudio, useSecretSequence
  components/
    three/               Three.js scene kit, CelestialScene, lazy wrapper, fallbacks
    sims/                TidesLab, NightLandscape, AxialTiltLab, DayLengthLab,
                         EcosystemLab, SandboxLab
    chapters/            Hero and chapters 02–08 plus Finale
    chrome/              Header, ProgressBar, ChapterRail, MenuOverlay, MeteorShower
    ui/                  Button, Range, Toggle, SimFrame, Reveal, Toast, InfoTip, Logo
  assets/planets/        NASA-derived Earth (day, specular, clouds, lights) and Moon maps
```

---

## Accessibility & performance notes

- Semantic sections and headings, a skip link, visible focus rings, labelled controls, `aria-pressed` toggles, live regions for quiz feedback and toasts, and a keyboard-operable comparison slider and focus-trapped menu.
- Every simulation can be paused or stepped back to neutral via its controls, and respects reduced-motion preferences.
- Heavy chapters are code-split. Three.js and planet textures load lazily only when the hero, finale or sandbox scroll into view.
- Canvas simulations pause via `IntersectionObserver` and `visibilitychange` when off-screen or hidden.

---

## Verification

Checked against the production build in headless Chrome:

- **Desktop (1440 × 900):** 95 interaction checks passed — hero scene, menu focus trap, all six labs, quiz flow, share / replay, reference filters, and horizontal-overflow checks.
- **Mobile (390 × 844 and 360 × 640):** 32 checks passed, including touch interactions, menu navigation, full-width canvases, and overflow checks.
- **No-WebGL fallback and `prefers-reduced-motion`:** 26 checks passed.
- `npm run build` succeeds (TypeScript + Vite production build); `npm run lint` reports 0 errors.
- Zero console errors across all runs.

---

## Credits

- Planetary textures are NASA-derived public-domain imagery (Blue Marble / Black Marble and Lunar Reconnaissance Orbiter frames), credited in the finale's **Imagery & credits** section.
- Scientific sources include NASA Science, NOAA, USGS, the American Museum of Natural History, PMC/NCBI, Dacke et al. (2013, *Current Biology*), Laskar et al. (1993, *Nature*), Williams (1991) on Coral Sea tidal rhythmites, and NASA eclipse records. See the in-app references for details and links.
- Built for the Hack Club Explorables Challenge.

import { lazy, Suspense } from 'react'
import { AppProvider } from './context/AppContext'
import { ProgressBar } from './components/chrome/ProgressBar'
import { Header } from './components/chrome/Header'
import { ChapterRail } from './components/chrome/ChapterRail'
import { MeteorShower } from './components/chrome/MeteorShower'
import { Toast } from './components/ui/Toast'
import { Hero } from './components/chapters/Hero'

const OceansChapter = lazy(() =>
  import('./components/chapters/OceansChapter').then((module) => ({ default: module.OceansChapter })),
)
const NightChapter = lazy(() =>
  import('./components/chapters/NightChapter').then((module) => ({ default: module.NightChapter })),
)
const TiltChapter = lazy(() =>
  import('./components/chapters/TiltChapter').then((module) => ({ default: module.TiltChapter })),
)
const TimeChapter = lazy(() =>
  import('./components/chapters/TimeChapter').then((module) => ({ default: module.TimeChapter })),
)
const LifeChapter = lazy(() =>
  import('./components/chapters/LifeChapter').then((module) => ({ default: module.LifeChapter })),
)
const SandboxChapter = lazy(() =>
  import('./components/chapters/SandboxChapter').then((module) => ({ default: module.SandboxChapter })),
)
const QuizChapter = lazy(() =>
  import('./components/chapters/QuizChapter').then((module) => ({ default: module.QuizChapter })),
)
const Finale = lazy(() =>
  import('./components/chapters/Finale').then((module) => ({ default: module.Finale })),
)

function ChapterFallback({ label }: { label: string }) {
  return (
    <div className="container-x py-28 md:py-36" role="status" aria-label={`Loading ${label}`}>
      <div className="h-px w-full bg-lunar/10" />
      <div className="mt-8 flex items-center gap-3">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan/60" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan" />
        </span>
        <span className="mono text-[10px] uppercase tracking-[0.2em] text-lunar/35">
          Loading {label}…
        </span>
      </div>
      <div className="mt-8 h-44 max-w-3xl animate-pulse rounded-sm border border-lunar/8 bg-lunar/[0.02]" />
    </div>
  )
}

function Experience() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <a
        href="#oceans"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-full focus:bg-lunar focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-space"
      >
        Skip to the chapters
      </a>

      <ProgressBar />
      <Header />

      <main id="main">
        <Hero />

        <section id="oceans" aria-labelledby="oceans-title">
          <Suspense fallback={<ChapterFallback label="The Oceans" />}>
            <OceansChapter />
          </Suspense>
        </section>

        <section id="night" aria-labelledby="night-title">
          <Suspense fallback={<ChapterFallback label="A Darker Night" />}>
            <NightChapter />
          </Suspense>
        </section>

        <section id="tilt" aria-labelledby="tilt-title">
          <Suspense fallback={<ChapterFallback label="Earth’s Wobble" />}>
            <TiltChapter />
          </Suspense>
        </section>

        <section id="time" aria-labelledby="time-title">
          <Suspense fallback={<ChapterFallback label="The Length of a Day" />}>
            <TimeChapter />
          </Suspense>
        </section>

        <section id="life" aria-labelledby="life-title">
          <Suspense fallback={<ChapterFallback label="Life Without the Moon" />}>
            <LifeChapter />
          </Suspense>
        </section>

        <section id="sandbox" aria-labelledby="sandbox-title">
          <Suspense fallback={<ChapterFallback label="Planetary Sandbox" />}>
            <SandboxChapter />
          </Suspense>
        </section>

        <section id="quiz" aria-labelledby="quiz-title">
          <Suspense fallback={<ChapterFallback label="Test Your Knowledge" />}>
            <QuizChapter />
          </Suspense>
        </section>

        <Suspense fallback={<ChapterFallback label="Finale" />}>
          <Finale />
        </Suspense>
      </main>

      <ChapterRail />
      <Toast />
      <MeteorShower />
      <div className="grain-overlay" aria-hidden="true" />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Experience />
    </AppProvider>
  )
}

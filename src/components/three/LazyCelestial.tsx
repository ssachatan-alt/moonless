import { lazy, Suspense } from 'react'
import { CelestialFallback } from './CelestialFallback'

const CelestialScene = lazy(() =>
  import('./CelestialScene').then((module) => ({ default: module.CelestialScene })),
)

interface LazyCelestialProps {
  variant?: 'hero' | 'finale'
  moonPresent: boolean
  reduceMotion?: boolean
  className?: string
}

/**
 * Code-splits Three.js out of the initial bundle. The CSS fallback paints
 * immediately and doubles as the no-WebGL experience.
 */
export function LazyCelestial(props: LazyCelestialProps) {
  return (
    <Suspense
      fallback={
        <div className="relative h-full w-full">
          <CelestialFallback variant={props.variant} moonPresent={props.moonPresent} />
        </div>
      }
    >
      <CelestialScene {...props} />
    </Suspense>
  )
}

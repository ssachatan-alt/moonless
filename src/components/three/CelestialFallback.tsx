import { cn } from '../../lib/utils'
import earthDayUrl from '../../assets/planets/earth_day.jpg'
import moonUrl from '../../assets/planets/moon.jpg'

interface CelestialFallbackProps {
  variant?: 'hero' | 'finale'
  moonPresent: boolean
}

const STAR_LAYER_ONE =
  'radial-gradient(1px 1px at 22px 31px, rgba(255,255,255,0.95), transparent), radial-gradient(1px 1px at 94px 118px, rgba(190,220,255,0.8), transparent), radial-gradient(1.5px 1.5px at 165px 58px, #ffffff, transparent), radial-gradient(1px 1px at 238px 194px, rgba(255,235,205,0.85), transparent), radial-gradient(1px 1px at 310px 82px, rgba(217,226,242,0.75), transparent), radial-gradient(1.2px 1.2px at 52px 176px, rgba(103,232,249,0.8), transparent)'

const STAR_LAYER_TWO =
  'radial-gradient(1px 1px at 14px 180px, rgba(255,255,255,0.8), transparent), radial-gradient(1.4px 1.4px at 132px 64px, rgba(217,226,242,0.9), transparent), radial-gradient(1px 1px at 214px 140px, rgba(180,205,255,0.7), transparent), radial-gradient(1px 1px at 88px 22px, rgba(255,255,255,0.8), transparent), radial-gradient(1.2px 1.2px at 300px 210px, rgba(255,232,200,0.7), transparent)'

/**
 * CSS-only stand-in for devices without WebGL (or while textures load).
 * It uses the same NASA Earth/Moon imagery so the hero still feels complete.
 */
export function CelestialFallback({ variant = 'hero', moonPresent }: CelestialFallbackProps) {
  const isFinale = variant === 'finale'

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#03050b]" aria-hidden="true">
      <div
        className="absolute inset-0 opacity-80"
        style={{ backgroundImage: STAR_LAYER_ONE, backgroundSize: '360px 250px' }}
      />
      <div
        className="absolute inset-0 animate-pulse-soft opacity-60"
        style={{ backgroundImage: STAR_LAYER_TWO, backgroundSize: '420px 300px' }}
      />
      <div className="absolute -left-[12%] top-[6%] h-[60%] w-[60%] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.2),transparent_62%)] blur-3xl" />
      <div className="absolute -right-[15%] bottom-[8%] h-[65%] w-[65%] rounded-full bg-[radial-gradient(circle,rgba(57,123,255,0.22),transparent_62%)] blur-3xl" />

      <div
        className={cn(
          'absolute aspect-square',
          isFinale
            ? 'bottom-[-20%] left-1/2 w-[82vw] max-w-[560px] -translate-x-1/2 md:bottom-[-16%] md:left-auto md:right-[3%] md:translate-x-0 lg:max-w-[680px]'
            : 'bottom-[-17%] left-1/2 w-[80vw] max-w-[480px] -translate-x-1/2 md:bottom-auto md:left-auto md:right-[4%] md:top-1/2 md:w-[44vw] md:max-w-[660px] md:translate-x-0 md:-translate-y-1/2',
        )}
      >
        <div
          className="absolute inset-0 rounded-full bg-cover bg-center"
          style={{
            backgroundImage: `url(${earthDayUrl})`,
            boxShadow:
              '0 0 120px rgba(57,123,255,0.38), inset -52px -42px 100px rgba(0,0,0,0.86), inset 18px 14px 40px rgba(103,232,249,0.18)',
          }}
        />
        <div className="absolute -inset-[3.5%] rounded-full border border-earth/25 blur-[3px]" />
        <div className="absolute -inset-[8%] rounded-full border border-cyan/10" />
        <div className="absolute left-1/2 top-1/2 aspect-square w-[165%] -translate-x-1/2 -translate-y-1/2 animate-spin-slow rounded-full border border-dashed border-lunar/15">
          <div
            className={cn(
              'absolute left-1/2 top-0 h-[9%] w-[9%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cover bg-center shadow-[0_0_30px_rgba(217,226,242,0.5)] transition-opacity duration-1000',
              moonPresent ? 'opacity-100' : 'opacity-0',
            )}
            style={{ backgroundImage: `url(${moonUrl})` }}
          />
        </div>
      </div>
    </div>
  )
}

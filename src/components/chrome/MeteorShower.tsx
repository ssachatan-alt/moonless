import { useMemo } from 'react'
import { useApp } from '../../context/AppContext'
import { seededRandom } from '../../lib/utils'

interface Meteor {
  left: string
  top: string
  width: string
  duration: string
  delay: string
  opacity: number
}

export function MeteorShower() {
  const { meteorShower, reduceMotion } = useApp()

  const meteors = useMemo<Meteor[]>(() => {
    const random = seededRandom(7919)
    return Array.from({ length: 18 }, () => ({
      left: `${40 + random() * 62}%`,
      top: `${-8 + random() * 38}%`,
      width: `${90 + random() * 130}px`,
      duration: `${1.7 + random() * 1.5}s`,
      delay: `${random() * 3.8}s`,
      opacity: 0.55 + random() * 0.45,
    }))
  }, [])

  if (!meteorShower || reduceMotion) return null

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[66] overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_10%,rgba(103,232,249,0.08),transparent_55%)]" />
      {meteors.map((meteor, index) => (
        <span
          key={index}
          className="absolute h-px rounded-full bg-gradient-to-r from-transparent via-white to-transparent"
          style={{
            left: meteor.left,
            top: meteor.top,
            width: meteor.width,
            opacity: meteor.opacity,
            filter: 'drop-shadow(0 0 5px rgba(103,232,249,0.9))',
            animation: `meteor-fall ${meteor.duration} linear ${meteor.delay} 1 both`,
          }}
        />
      ))}
    </div>
  )
}

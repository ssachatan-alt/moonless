import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'

export function ProgressBar() {
  const { scrollYProgress } = useScroll()
  const reduce = useReducedMotion()
  const smooth = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 32,
    restDelta: 0.001,
  })

  return (
    <motion.div
      className="pointer-events-none fixed inset-x-0 top-0 z-[62] h-[2px] origin-left bg-gradient-to-r from-earth via-cyan to-aurora shadow-[0_0_18px_rgba(103,232,249,0.55)]"
      style={{ scaleX: reduce ? scrollYProgress : smooth }}
      aria-hidden="true"
    />
  )
}

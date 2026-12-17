import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Sparkles, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function Toast() {
  const { toast, dismissToast } = useApp()
  const reduce = useReducedMotion()

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-5 z-[76] flex justify-center sm:bottom-7"
      aria-live="polite"
      role="status"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex max-w-xl items-center gap-3 border border-cyan/20 bg-[#0a1022]/95 px-4 py-3 shadow-[0_24px_80px_rgba(0,0,0,0.6)] backdrop-blur-xl"
          >
            <Sparkles size={15} className="shrink-0 text-cyan" strokeWidth={1.7} />
            <p className="text-[12.5px] leading-snug text-lunar/82">{toast.message}</p>
            <button
              type="button"
              className="ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lunar/40 transition-colors hover:text-lunar"
              onClick={dismissToast}
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

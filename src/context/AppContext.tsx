import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useReducedMotion } from 'motion/react'
import { useAmbientAudio } from '../hooks/useAmbientAudio'
import { useSecretSequence } from '../hooks/useSecretSequence'

interface Toast {
  id: number
  message: string
}

interface AppContextValue {
  moonPresent: boolean
  removeMoon: () => void
  restoreMoon: () => void
  soundEnabled: boolean
  toggleSound: () => Promise<void>
  playTone: (frequency?: number, duration?: number, volume?: number) => void
  reduceMotion: boolean
  toast: Toast | null
  notify: (message: string) => void
  dismissToast: () => void
  meteorShower: boolean
  triggerMeteorShower: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [moonPresent, setMoonPresent] = useState(true)
  const [toast, setToast] = useState<Toast | null>(null)
  const [meteorShower, setMeteorShower] = useState(false)
  const toastTimer = useRef<number | null>(null)
  const meteorTimer = useRef<number | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const reduceMotion = Boolean(prefersReducedMotion)
  const audio = useAmbientAudio()

  const notify = useCallback((message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast({ id: Date.now() + Math.random(), message })
    toastTimer.current = window.setTimeout(() => setToast(null), 5200)
  }, [])

  const dismissToast = useCallback(() => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast(null)
  }, [])

  const triggerMeteorShower = useCallback(() => {
    setMeteorShower(false)
    window.requestAnimationFrame(() => setMeteorShower(true))
    if (meteorTimer.current) window.clearTimeout(meteorTimer.current)
    meteorTimer.current = window.setTimeout(() => setMeteorShower(false), 9000)
    notify('Easter egg unlocked: a private meteor shower. The night sky rewards patience.')
    audio.tone(523.25, 1.4, 0.022)
  }, [audio, notify])

  useSecretSequence('moon', triggerMeteorShower)

  const removeMoon = useCallback(() => {
    setMoonPresent(false)
    audio.tone(64, 2.4, 0.05)
  }, [audio])

  const restoreMoon = useCallback(() => {
    setMoonPresent(true)
    audio.tone(392, 1.1, 0.03)
  }, [audio])

  const toggleSound = useCallback(async () => {
    if (audio.enabled) {
      audio.stop()
      return
    }
    const started = await audio.start()
    if (!started) {
      notify('Your browser blocked ambient audio. Try again after interacting with the page.')
    }
  }, [audio, notify])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      if (meteorTimer.current) window.clearTimeout(meteorTimer.current)
    }
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      moonPresent,
      removeMoon,
      restoreMoon,
      soundEnabled: audio.enabled,
      toggleSound,
      playTone: audio.tone,
      reduceMotion,
      toast,
      notify,
      dismissToast,
      meteorShower,
      triggerMeteorShower,
    }),
    [
      moonPresent,
      removeMoon,
      restoreMoon,
      audio.enabled,
      audio.tone,
      toggleSound,
      reduceMotion,
      toast,
      notify,
      dismissToast,
      meteorShower,
      triggerMeteorShower,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used inside AppProvider')
  }
  return context
}

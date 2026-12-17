import { useCallback, useEffect, useRef, useState } from 'react'

export function useFullscreen<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [isNative, setIsNative] = useState(false)
  const [isPseudo, setIsPseudo] = useState(false)

  useEffect(() => {
    const onChange = () => {
      setIsNative(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    if (!isPseudo) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsPseudo(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [isPseudo])

  const toggle = useCallback(async () => {
    if (isPseudo) {
      setIsPseudo(false)
      return
    }
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen()
      } catch {
        // Ignore browsers that refuse to exit.
      }
      return
    }
    const element = ref.current
    if (!element) return
    if (typeof element.requestFullscreen === 'function') {
      try {
        await element.requestFullscreen()
        return
      } catch {
        // iOS Safari does not support arbitrary element fullscreen.
      }
    }
    setIsPseudo(true)
  }, [isPseudo])

  const close = useCallback(async () => {
    if (isPseudo) {
      setIsPseudo(false)
      return
    }
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen()
      } catch {
        // Ignore.
      }
    }
  }, [isPseudo])

  return {
    ref,
    isNative,
    isPseudo,
    expanded: isNative || isPseudo,
    toggle,
    close,
  }
}

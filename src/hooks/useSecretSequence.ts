import { useEffect, useRef } from 'react'

export function useSecretSequence(sequence: string, onMatch: () => void) {
  const bufferRef = useRef('')
  const callbackRef = useRef(onMatch)
  callbackRef.current = onMatch

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (target instanceof HTMLElement) {
        const tag = target.tagName.toLowerCase()
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target.isContentEditable
        ) {
          return
        }
      }
      if (event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }
      bufferRef.current = (bufferRef.current + event.key.toLowerCase()).slice(
        -sequence.length,
      )
      if (bufferRef.current === sequence.toLowerCase()) {
        bufferRef.current = ''
        callbackRef.current()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [sequence])
}

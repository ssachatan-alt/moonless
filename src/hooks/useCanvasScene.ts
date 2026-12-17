import { useEffect, useRef } from 'react'

export type DrawScene = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  delta: number,
) => void

interface UseCanvasSceneOptions {
  alpha?: boolean
  maxDpr?: number
}

/**
 * A small canvas render loop with DPR handling, resize support,
 * offscreen pausing, and automatic cleanup.
 */
export function useCanvasScene(
  draw: DrawScene,
  { alpha = false, maxDpr = 2 }: UseCanvasSceneOptions = {},
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawRef = useRef(draw)
  drawRef.current = draw

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha })
    if (!ctx) return

    let width = 1
    let height = 1
    let dpr = 1
    let frame = 0
    let running = true
    let visible = true
    let lastTime = 0
    let started = false

    const drawOnce = (now: number) => {
      if (!started) {
        lastTime = now
        started = true
      }
      const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)
      drawRef.current(ctx, width, height, now / 1000, delta)
    }

    const loop = (now: number) => {
      if (!running) return
      frame = window.requestAnimationFrame(loop)
      if (!visible || document.hidden) return
      drawOnce(now)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const nextWidth = Math.max(1, rect.width)
      const nextHeight = Math.max(1, rect.height)
      const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr)
      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return
      width = nextWidth
      height = nextHeight
      dpr = nextDpr
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = true
      started = false
      drawOnce(performance.now())
    }

    resize()

    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(canvas)
    } else {
      window.addEventListener('resize', resize)
    }

    let intersectionObserver: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true
          if (visible) {
            started = false
          }
        },
        { rootMargin: '160px 0px' },
      )
      intersectionObserver.observe(canvas)
    }

    const onVisibility = () => {
      if (!document.hidden) started = false
    }
    document.addEventListener('visibilitychange', onVisibility)

    frame = window.requestAnimationFrame(loop)

    return () => {
      running = false
      window.cancelAnimationFrame(frame)
      resizeObserver?.disconnect()
      if (!resizeObserver) window.removeEventListener('resize', resize)
      intersectionObserver?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [alpha, maxDpr])

  return canvasRef
}

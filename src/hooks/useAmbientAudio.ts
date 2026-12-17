import { useCallback, useEffect, useRef, useState } from 'react'

interface AudioGraph {
  context: AudioContext
  master: GainNode
  droneGain: GainNode
  noiseGain: GainNode
  droneOscillators: OscillatorNode[]
  noiseSource: AudioBufferSourceNode
}

interface AudioWindow extends Window {
  webkitAudioContext?: typeof AudioContext
}

/**
 * A tiny generative ambient bed. No audio files, no autoplay:
 * the AudioContext is only created after a user gesture.
 */
export function useAmbientAudio() {
  const graphRef = useRef<AudioGraph | null>(null)
  const suspendTimerRef = useRef<number | null>(null)
  const [enabled, setEnabled] = useState(false)

  const buildGraph = useCallback((): AudioGraph | null => {
    if (graphRef.current) return graphRef.current
    if (typeof window === 'undefined') return null

    const AudioCtor =
      window.AudioContext || (window as AudioWindow).webkitAudioContext
    if (!AudioCtor) return null

    const context = new AudioCtor()
    const master = context.createGain()
    master.gain.value = 0
    master.connect(context.destination)

    // Low, slowly breathing drone.
    const droneGain = context.createGain()
    droneGain.gain.value = 0.03
    const droneFilter = context.createBiquadFilter()
    droneFilter.type = 'lowpass'
    droneFilter.frequency.value = 420
    droneFilter.Q.value = 0.7
    droneGain.connect(droneFilter)
    droneFilter.connect(master)

    const droneOscillators: OscillatorNode[] = []
    const frequencies = [55, 82.5, 110]
    const gains = [0.6, 0.32, 0.12]
    frequencies.forEach((frequency, index) => {
      const osc = context.createOscillator()
      const gain = context.createGain()
      osc.type = index === 2 ? 'triangle' : 'sine'
      osc.frequency.value = frequency
      gain.gain.value = gains[index]
      osc.connect(gain)
      gain.connect(droneGain)
      osc.start()
      droneOscillators.push(osc)
    })

    // Slow amplitude drift.
    const lfo = context.createOscillator()
    const lfoGain = context.createGain()
    lfo.frequency.value = 0.055
    lfoGain.gain.value = 0.012
    lfo.connect(lfoGain)
    lfoGain.connect(droneGain.gain)
    lfo.start()
    droneOscillators.push(lfo)

    // Filtered noise, like a distant solar wind.
    const bufferLength = Math.floor(context.sampleRate * 3)
    const noiseBuffer = context.createBuffer(1, bufferLength, context.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < bufferLength; i += 1) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.2
    }
    const noiseSource = context.createBufferSource()
    noiseSource.buffer = noiseBuffer
    noiseSource.loop = true
    const noiseFilter = context.createBiquadFilter()
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.value = 760
    noiseFilter.Q.value = 0.6
    const noiseGain = context.createGain()
    noiseGain.gain.value = 0.011
    noiseSource.connect(noiseFilter)
    noiseFilter.connect(noiseGain)
    noiseGain.connect(master)
    noiseSource.start()

    const graph: AudioGraph = {
      context,
      master,
      droneGain,
      noiseGain,
      droneOscillators,
      noiseSource,
    }
    graphRef.current = graph
    return graph
  }, [])

  const start = useCallback(async () => {
    const graph = buildGraph()
    if (!graph) return false
    if (suspendTimerRef.current) {
      window.clearTimeout(suspendTimerRef.current)
      suspendTimerRef.current = null
    }
    try {
      await graph.context.resume()
      const now = graph.context.currentTime
      graph.master.gain.cancelScheduledValues(now)
      graph.master.gain.setValueAtTime(Math.max(graph.master.gain.value, 0.0001), now)
      graph.master.gain.exponentialRampToValueAtTime(0.62, now + 2.4)
      setEnabled(true)
      return true
    } catch {
      return false
    }
  }, [buildGraph])

  const stop = useCallback(() => {
    const graph = graphRef.current
    setEnabled(false)
    if (!graph) return
    const now = graph.context.currentTime
    graph.master.gain.cancelScheduledValues(now)
    graph.master.gain.setValueAtTime(Math.max(graph.master.gain.value, 0.0001), now)
    graph.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.9)
    if (suspendTimerRef.current) window.clearTimeout(suspendTimerRef.current)
    suspendTimerRef.current = window.setTimeout(() => {
      void graph.context.suspend()
    }, 1100)
  }, [])

  const toggle = useCallback(async () => {
    if (enabled) {
      stop()
      return false
    }
    return start()
  }, [enabled, start, stop])

  const tone = useCallback(
    (frequency = 220, duration = 0.6, volume = 0.04) => {
      const graph = graphRef.current
      if (!graph || !enabled) return
      const now = graph.context.currentTime
      const osc = graph.context.createOscillator()
      const gain = graph.context.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(frequency, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      osc.connect(gain)
      gain.connect(graph.master)
      osc.start(now)
      osc.stop(now + duration + 0.05)
    },
    [enabled],
  )

  useEffect(() => {
    return () => {
      if (suspendTimerRef.current) window.clearTimeout(suspendTimerRef.current)
      const graph = graphRef.current
      if (!graph) return
      try {
        graph.droneOscillators.forEach((osc) => {
          try {
            osc.stop()
          } catch {
            // Already stopped.
          }
        })
        try {
          graph.noiseSource.stop()
        } catch {
          // Already stopped.
        }
        void graph.context.close()
      } catch {
        // The context may already be closed by the browser.
      }
      graphRef.current = null
    }
  }, [])

  return { enabled, start, stop, toggle, tone }
}

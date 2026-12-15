'use client'

import { useRef, useEffect } from 'react'
import { initRenderer, type RendererContext } from './renderer'
import type { ParticleMode } from './config'

type ParticleBackgroundProps = {
  mode?: ParticleMode
  particlesEnabled?: boolean
  replaySignal?: number
  onTitleReady?: () => void
}

export function ParticleBackground({
  mode = 'flock',
  particlesEnabled = false,
  replaySignal = 0,
  onTitleReady,
}: ParticleBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const ctxRef = useRef<RendererContext | null>(null)
  const onTitleReadyRef = useRef(onTitleReady)

  useEffect(() => {
    onTitleReadyRef.current = onTitleReady
  }, [onTitleReady])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const syncViewportWidth = () => {
      container.style.width = `${document.documentElement.clientWidth}px`
    }

    syncViewportWidth()
    window.addEventListener('resize', syncViewportWidth)

    ctxRef.current = initRenderer(canvas, container, {
      onTitleReady: () => onTitleReadyRef.current?.(),
    })

    return () => {
      window.removeEventListener('resize', syncViewportWidth)
      ctxRef.current?.dispose()
      ctxRef.current = null
    }
  }, [])

  useEffect(() => {
    ctxRef.current?.setParticlesEnabled(particlesEnabled)
  }, [particlesEnabled])

  useEffect(() => {
    ctxRef.current?.setMode(mode)
  }, [mode])

  useEffect(() => {
    if (replaySignal > 0) {
      ctxRef.current?.replayWipe()
    }
  }, [replaySignal])

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute top-0 h-full overflow-hidden"
      style={{
        left: '50%',
        transform: 'translateX(-50%)',
      }}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none block h-full w-full"
      />
    </div>
  )
}

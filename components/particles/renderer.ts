/**
 * Three.js 场景初始化、渲染循环、层级整合与模式控制
 */

import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
} from 'three'
import { getConfig, type ParticleMode } from './config'
import { Pointer } from './pointer'
import { FlockLayer } from './flock-layer'
import { DomObstacles } from './dom-obstacles'
import { TitleMsdfLayer } from './title-msdf-layer'

export type RendererContext = {
  dispose: () => void
  setMode: (mode: ParticleMode) => void
  setParticlesEnabled: (enabled: boolean) => void
  replayWipe: () => void
}

export type InitRendererOptions = {
  onTitleReady?: () => void
}

export function initRenderer(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
  options: InitRendererOptions = {}
): RendererContext | null {
  const config = getConfig()
  if (!config) return null

  const width = container.clientWidth
  const height = container.clientHeight

  // Scene
  const scene = new Scene()

  // Camera
  const camera = new PerspectiveCamera(
    config.camera.fov,
    width / height,
    0.1,
    100
  )
  camera.position.z = config.camera.z
  camera.updateMatrixWorld()

  // Renderer
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
  })
  const pixelRatio = Math.min(window.devicePixelRatio, 1.5)
  renderer.setSize(width, height)
  renderer.setPixelRatio(pixelRatio)

  // Layers
  const pointer = new Pointer(container)
  const titleLayer = new TitleMsdfLayer(scene, camera, container, options.onTitleReady)
  const flockLayer = new FlockLayer(scene, config, pixelRatio)
  const domObstacles = new DomObstacles(camera, container)

  let particlesActive = false
  let currentMode: ParticleMode = 'flock'
  flockLayer.setVisible(false)

  // 字体加载稳定后再次同步 3D 标题与 DOM 位置
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      if (!disposed) titleLayer.syncTransformToDomTitle()
    })
  }

  // Resize
  let resizeTimeout: ReturnType<typeof setTimeout> | null = null
  const onResize = () => {
    if (resizeTimeout) clearTimeout(resizeTimeout)
    resizeTimeout = setTimeout(() => {
      const w = container.clientWidth
      const h = container.clientHeight
      if (w === 0 || h === 0) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
      domObstacles.markDirty()
      domObstacles.update()
      titleLayer.syncTransformToDomTitle()
    }, 100)
  }
  window.addEventListener('resize', onResize)

  // Visibility & Viewport Intersection
  let isDocVisible = !document.hidden
  let isInViewport = true

  const checkPaused = () => !isDocVisible || !isInViewport

  const onVisibility = () => {
    isDocVisible = !document.hidden
  }
  document.addEventListener('visibilitychange', onVisibility)

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0]) {
        isInViewport = entries[0].isIntersecting
      }
    },
    { threshold: 0.05 }
  )

  intersectionObserver.observe(container)

  // Animation loop
  let animId = 0
  let last = performance.now()
  let disposed = false

  function tick(now: number) {
    if (disposed) return

    animId = requestAnimationFrame(tick)

    if (checkPaused()) {
      last = now
      return
    }

    const dt = Math.min((now - last) / 1000, 1 / 30)
    last = now

    pointer.update(dt)
    titleLayer.update(dt, pointer.anchorX, pointer.anchorY, pointer.active)

    if (particlesActive) {
      domObstacles.update()
      flockLayer.update(
        dt,
        pointer.anchorX,
        pointer.anchorY,
        pointer.angle,
        pointer.idleTime,
        domObstacles.rects,
        camera
      )
    }

    renderer.render(scene, camera)
  }

  animId = requestAnimationFrame(tick)

  return {
    setMode(mode: ParticleMode) {
      currentMode = mode
      flockLayer.setMode(mode)
      titleLayer.setMode(particlesActive ? mode : 'flock')
    },
    setParticlesEnabled(enabled: boolean) {
      particlesActive = enabled
      flockLayer.setVisible(enabled)
      if (enabled) {
        domObstacles.markDirty()
        domObstacles.update()
        titleLayer.setMode(currentMode)
      } else {
        titleLayer.setMode('flock')
      }
    },
    replayWipe() {
      titleLayer.replayWipe()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      intersectionObserver.disconnect()
      if (resizeTimeout) clearTimeout(resizeTimeout)

      pointer.dispose()
      titleLayer.dispose()
      flockLayer.dispose()
      domObstacles.dispose()

      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}

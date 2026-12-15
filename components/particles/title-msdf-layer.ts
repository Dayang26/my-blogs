/**
 * 3D 空间排版层：基于 Lettra MSDF 字体度量与自定义 GLSL Shader
 * 支持：
 * - 与粒子层共享同一场景深度缓冲，实现真实 Z 轴前后穿插
 * - Wipe 渐隐擦除浮现（Morph 模式自动隐退避让）
 * - 鼠标水波折射高光与柔和 3D 视差倾角
 * - 亮/暗主题动态着色
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  LinearFilter,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three'
import { layout, parseFont, type FontInput } from 'lettra'
import type { ParticleMode } from './config'

const vertexShader = /* glsl */ `
  attribute float aLayoutX;
  varying vec2 vUv;
  varying float vLayoutX;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vLayoutX = aLayoutX;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uAtlasSize;
  uniform float uDistanceRange;
  uniform float uTime;
  uniform float uWipe;
  uniform vec2 uPointerWorld;
  uniform float uPointerActive;
  uniform vec3 uFillColor;
  uniform vec3 uRimColor;

  varying vec2 vUv;
  varying float vLayoutX;
  varying vec3 vWorldPos;

  float median(float r, float g, float b) {
    return max(min(r, g), min(max(r, g), b));
  }

  void main() {
    // 计算鼠标附近的波纹折射
    vec2 toPointer = vWorldPos.xy - uPointerWorld;
    float pointerDist = length(toPointer);
    float rippleMask = smoothstep(1.35, 0.0, pointerDist) * uPointerActive;
    float rippleWave = sin(pointerDist * 14.0 - uTime * 6.0);
    vec2 rippleDir = pointerDist > 0.001 ? toPointer / pointerDist : vec2(0.0);
    vec2 uvOffset = rippleDir * (rippleWave * 0.0014 * rippleMask);

    vec3 sampleRgb = texture2D(uMap, vUv + uvOffset).rgb;
    float sigDist = median(sampleRgb.r, sampleRgb.g, sampleRgb.b);

    // 基于屏幕微分自适应抗锯齿宽度
    vec2 unitRange = vec2(uDistanceRange) / uAtlasSize;
    vec2 screenTexSize = vec2(1.0) / max(fwidth(vUv), vec2(1e-5));
    float screenPxRange = max(0.5 * dot(unitRange, screenTexSize), 1.0);

    // Lettra Wipe 侵蚀展开效果：当 uWipe = 1.0 时确保右端 x = 1.0 也完全展开
    float bandWidth = 0.35;
    float wipeProgress = clamp((uWipe * (1.0 + bandWidth) - vLayoutX) / bandWidth, 0.0, 1.0);
    float wipeEased = wipeProgress * wipeProgress * (3.0 - 2.0 * wipeProgress);
    float threshold = mix(0.95, 0.5, wipeEased);

    float screenPxDistance = screenPxRange * (sigDist - threshold);
    float alpha = clamp(screenPxDistance + 0.5, 0.0, 1.0) * wipeEased;

    // 保留核心深度写入以便与三维粒子产生前后穿插
    if (alpha < 0.08) discard;

    // 边缘冰晶折射泛光 + 鼠标扫过微高光
    float edgeFactor = smoothstep(0.58, 0.46, sigDist);
    float sheen = clamp((rippleWave * 0.5 + 0.5) * rippleMask * 0.85 + edgeFactor * 0.28, 0.0, 1.0);
    vec3 finalColor = mix(uFillColor, uRimColor, sheen);

    gl_FragColor = vec4(finalColor, alpha);
  }
`

export class TitleMsdfLayer {
  private mesh: Mesh | null = null
  private geometry: BufferGeometry | null = null
  private material: ShaderMaterial | null = null
  private texture: Texture | null = null
  private disposed = false

  private wipeTarget = 1
  private wipeCurrent = 0
  private mode: ParticleMode = 'flock'
  private elapsed = 0

  private worldCenter = new Vector3(0, 0.95, 0)
  private targetWorldWidth = 3.2
  private layoutRawWidth = 365
  private themeObserver: MutationObserver | null = null

  private pointerWorld = new Vector2(0, 0)
  private pointerActiveSmooth = 0
  private static vTmp = new Vector3()

  constructor(
    private scene: Scene,
    private camera: PerspectiveCamera,
    private container: HTMLElement,
    private onReady?: () => void
  ) {
    this.loadAssets()
    this.observeTheme()
  }

  private getThemeColors(): { fill: Color; rim: Color } {
    const isDark =
      typeof document !== 'undefined' &&
      (document.documentElement.getAttribute('data-theme') === 'dark' ||
        document.documentElement.classList.contains('dark'))

    if (isDark) {
      return {
        fill: new Color('#f8fafc'),
        rim: new Color('#38bdf8'),
      }
    }
    return {
      fill: new Color('#0f172a'),
      rim: new Color('#0066cc'),
    }
  }

  private observeTheme() {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return
    this.themeObserver = new MutationObserver(() => {
      if (!this.material) return
      const { fill, rim } = this.getThemeColors()
      this.material.uniforms.uFillColor!.value.copy(fill)
      this.material.uniforms.uRimColor!.value.copy(rim)
    })
    this.themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    })
  }

  private async loadAssets() {
    try {
      const [fontJsonRes, texture] = await Promise.all([
        fetch('/fonts/snowline-display.json').then((r) => {
          if (!r.ok) throw new Error('Failed to load snowline-display.json')
          return r.json() as Promise<FontInput>
        }),
        new Promise<Texture>((resolve, reject) => {
          new TextureLoader().load(
            '/fonts/snowline-display.png',
            (tex) => {
              tex.colorSpace = NoColorSpace
              tex.flipY = false
              tex.generateMipmaps = false
              tex.minFilter = LinearFilter
              tex.magFilter = LinearFilter
              tex.premultiplyAlpha = false
              tex.needsUpdate = true
              resolve(tex)
            },
            undefined,
            reject
          )
        }),
      ])

      if (this.disposed) {
        texture.dispose()
        return
      }

      this.texture = texture
      const font = parseFont(fontJsonRes)
      const res = layout(font, 'SnowLine', { align: 'center' })
      this.layoutRawWidth = Math.max(1, res.width)

      const count = res.glyphs.length
      const positions = new Float32Array(count * 4 * 3)
      const uvs = new Float32Array(count * 4 * 2)
      const layoutXAttr = new Float32Array(count * 4)
      const indices = new Uint16Array(count * 6)

      const cx = res.inkOrigin.x + res.width / 2
      const cy = res.inkOrigin.y + res.height / 2
      const invW = 1 / Math.max(1e-4, res.width)

      for (let i = 0; i < count; i++) {
        const g = res.glyphs[i]!
        const x0 = g.x - cx
        const x1 = g.x + g.w - cx
        const y0 = -(g.y - cy)
        const y1 = -(g.y + g.h - cy)

        const lx0 = Math.max(0, Math.min(1, (g.x - res.inkOrigin.x) * invW))
        const lx1 = Math.max(0, Math.min(1, (g.x + g.w - res.inkOrigin.x) * invW))

        const vBase = i * 4
        positions.set([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], vBase * 3)
        uvs.set([g.u0, g.v0, g.u1, g.v0, g.u1, g.v1, g.u0, g.v1], vBase * 2)
        layoutXAttr.set([lx0, lx1, lx1, lx0], vBase)

        const iBase = i * 6
        indices.set([vBase, vBase + 2, vBase + 1, vBase, vBase + 3, vBase + 2], iBase)
      }

      this.geometry = new BufferGeometry()
      this.geometry.setAttribute('position', new BufferAttribute(positions, 3))
      this.geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
      this.geometry.setAttribute('aLayoutX', new BufferAttribute(layoutXAttr, 1))
      this.geometry.setIndex(new BufferAttribute(indices, 1))

      const { fill, rim } = this.getThemeColors()

      this.material = new ShaderMaterial({
        transparent: true,
        depthWrite: true,
        depthTest: true,
        side: DoubleSide,
        uniforms: {
          uMap: { value: texture },
          uAtlasSize: { value: new Vector2(font.atlas.width, font.atlas.height) },
          uDistanceRange: { value: font.distanceRange },
          uTime: { value: 0 },
          uWipe: { value: 0 },
          uPointerWorld: { value: this.pointerWorld },
          uPointerActive: { value: 0 },
          uFillColor: { value: fill },
          uRimColor: { value: rim },
        },
        vertexShader,
        fragmentShader,
      })

      this.mesh = new Mesh(this.geometry, this.material)
      this.mesh.renderOrder = 1
      this.syncTransformToDomTitle()
      this.scene.add(this.mesh)

      this.onReady?.()
    } catch (err) {
      console.warn('[TitleMsdfLayer] Asset load skipped, keeping DOM title fallback:', err)
    }
  }

  /** 将 3D 标题尺寸与中心位置对齐页面中的 DOM <h1> 占位元素 */
  public syncTransformToDomTitle() {
    if (typeof document === 'undefined') return
    const el = document.querySelector('[data-hero-title="true"]') as HTMLElement | null
    if (!el) return

    const rect = el.getBoundingClientRect()
    const containerRect = this.container.getBoundingClientRect()
    if (rect.width === 0 || containerRect.width === 0 || containerRect.height === 0) return

    const camPos = this.camera.position

    const toWorldZ0 = (clientX: number, clientY: number) => {
      const nx = ((clientX - containerRect.left) / containerRect.width) * 2 - 1
      const ny = -((clientY - containerRect.top) / containerRect.height) * 2 + 1
      const v = TitleMsdfLayer.vTmp.set(nx, ny, 0.5).unproject(this.camera)
      v.sub(camPos).normalize()
      const dist = -camPos.z / v.z
      return { x: camPos.x + v.x * dist, y: camPos.y + v.y * dist }
    }

    const leftP = toWorldZ0(rect.left, rect.top + rect.height / 2)
    const rightP = toWorldZ0(rect.right, rect.top + rect.height / 2)

    this.worldCenter.set((leftP.x + rightP.x) / 2, (leftP.y + rightP.y) / 2, 0)
    // 略微补偿字符左右留白，保持与 DOM 标题视觉宽度自然契合
    this.targetWorldWidth = Math.max(0.8, Math.abs(rightP.x - leftP.x) * 1.02)

    if (this.mesh) {
      const s = this.targetWorldWidth / this.layoutRawWidth
      this.mesh.scale.set(s, s, s)
      this.mesh.position.copy(this.worldCenter)
    }
  }

  public setMode(mode: ParticleMode) {
    this.mode = mode
    this.wipeTarget = mode === 'morph' ? 0 : 1
  }

  public replayWipe() {
    this.wipeCurrent = 0
    this.wipeTarget = this.mode === 'morph' ? 0 : 1
  }

  public update(dt: number, anchorX: number, anchorY: number, pointerActive: boolean) {
    this.elapsed += dt
    if (!this.mesh || !this.material) return

    // 平滑 Wipe 进度
    const wipeSpeed = this.wipeTarget > this.wipeCurrent ? 1.15 : 2.8
    this.wipeCurrent += (this.wipeTarget - this.wipeCurrent) * Math.min(1, dt * wipeSpeed * 2.2)
    if (Math.abs(this.wipeTarget - this.wipeCurrent) < 0.002) {
      this.wipeCurrent = this.wipeTarget
    }

    // 把鼠标 NDC anchor 投影到 z=0 平面以驱动波纹折射
    const v = TitleMsdfLayer.vTmp.set(anchorX, anchorY, 0.5).unproject(this.camera)
    v.sub(this.camera.position).normalize()
    const dist = -this.camera.position.z / v.z
    this.pointerWorld.set(
      this.camera.position.x + v.x * dist,
      this.camera.position.y + v.y * dist
    )

    const targetActive = pointerActive ? 1 : 0
    this.pointerActiveSmooth += (targetActive - this.pointerActiveSmooth) * Math.min(1, dt * 6)

    // 柔和 3D 视差倾角
    const targetRotY = anchorX * 0.11
    const targetRotX = -anchorY * 0.07
    const rotDamp = Math.min(1, dt * 5)
    this.mesh.rotation.y += (targetRotY - this.mesh.rotation.y) * rotDamp
    this.mesh.rotation.x += (targetRotX - this.mesh.rotation.x) * rotDamp

    this.material.uniforms.uTime!.value = this.elapsed
    this.material.uniforms.uWipe!.value = this.wipeCurrent
    this.material.uniforms.uPointerActive!.value = this.pointerActiveSmooth
  }

  public dispose() {
    this.disposed = true
    this.themeObserver?.disconnect()
    if (this.mesh) this.scene.remove(this.mesh)
    this.geometry?.dispose()
    this.material?.dispose()
    this.texture?.dispose()
  }
}

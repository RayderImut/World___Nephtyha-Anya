import * as THREE from 'three'
import type { RealmMode } from '../types/data'

export interface FallbackTextureOptions {
  key: string
  realm: RealmMode
  variant: 'character' | 'card' | 'pos04'
  title: string
  subtitle?: string
  assetPath: string
  width?: number
  height?: number
  seed?: number
}

const textureCache = new Map<string, THREE.CanvasTexture>()
const dataUrlCache = new Map<string, string>()

function drawAnkh(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string
) {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, 3 * scale)
  ctx.lineCap = 'round'

  ctx.beginPath()
  ctx.ellipse(0, -28 * scale, 15 * scale, 20 * scale, 0, 0, Math.PI * 2)
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(0, -8 * scale)
  ctx.lineTo(0, 44 * scale)
  ctx.moveTo(-24 * scale, 6 * scale)
  ctx.lineTo(24 * scale, 6 * scale)
  ctx.stroke()
  ctx.restore()
}

function renderFallbackCanvas(opts: FallbackTextureOptions): HTMLCanvasElement {
  const isDivine = opts.realm === 'divine'
  const w = opts.width ?? (opts.variant === 'pos04' ? 1024 : opts.variant === 'card' ? 1024 : 1280)
  const h = opts.height ?? (opts.variant === 'pos04' ? 576 : opts.variant === 'card' ? 1280 : 1760)
  const seed = opts.seed ?? 1

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  ctx.clearRect(0, 0, w, h)

  const primary = isDivine ? '#D4AF37' : '#00F0FF'
  const secondary = isDivine ? '#3FE0D0' : '#FF2A85'
  const ink = isDivine ? '#2C1E16' : '#F4F0FA'
  const muted = isDivine ? '#8C6D46' : '#9E93B8'

  if (opts.variant === 'character') {
    // True transparent alpha canvas — floating goddess silhouette & sacred geometry
    const cx = w * 0.5
    const cy = h * 0.45

    // Soft radial aura behind silhouette (transparent edges)
    const aura = ctx.createRadialGradient(cx, cy, w * 0.04, cx, cy, w * 0.46)
    if (isDivine) {
      aura.addColorStop(0, 'rgba(246, 211, 101, 0.42)')
      aura.addColorStop(0.55, 'rgba(250, 214, 200, 0.24)')
      aura.addColorStop(1, 'rgba(255, 244, 235, 0)')
    } else {
      aura.addColorStop(0, 'rgba(123, 44, 191, 0.48)')
      aura.addColorStop(0.5, 'rgba(0, 240, 255, 0.16)')
      aura.addColorStop(1, 'rgba(5, 4, 10, 0)')
    }
    ctx.fillStyle = aura
    ctx.fillRect(0, 0, w, h)

    // Sacred solar / eclipse halo ring behind head
    ctx.save()
    ctx.strokeStyle = primary
    ctx.globalAlpha = 0.68
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(cx, h * 0.28, w * 0.24, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = secondary
    ctx.setLineDash([7, 11])
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(cx, h * 0.28, w * 0.3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()

    // Stylized 2.5D Egyptian Goddess Silhouette (transparent exterior)
    ctx.save()
    const bodyGrad = ctx.createLinearGradient(cx, h * 0.16, cx, h * 0.86)
    if (isDivine) {
      bodyGrad.addColorStop(0, 'rgba(255, 252, 246, 0.94)')
      bodyGrad.addColorStop(0.55, 'rgba(250, 224, 195, 0.88)')
      bodyGrad.addColorStop(1, 'rgba(212, 175, 55, 0.55)')
    } else {
      bodyGrad.addColorStop(0, 'rgba(24, 16, 46, 0.95)')
      bodyGrad.addColorStop(0.55, 'rgba(42, 18, 72, 0.9)')
      bodyGrad.addColorStop(1, 'rgba(123, 44, 191, 0.48)')
    }

    // Crown / Horned Solar Disk silhouette
    ctx.fillStyle = primary
    ctx.beginPath()
    ctx.arc(cx, h * 0.17, w * 0.045, 0, Math.PI * 2)
    ctx.fill()

    // Flowing hair & gown silhouette
    ctx.fillStyle = bodyGrad
    ctx.strokeStyle = primary
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.arc(cx, h * 0.27, w * 0.095, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Shoulders, waist, and flowing slit gown
    ctx.beginPath()
    ctx.moveTo(cx - w * 0.13, h * 0.38)
    ctx.quadraticCurveTo(cx, h * 0.35, cx + w * 0.13, h * 0.38)
    ctx.bezierCurveTo(
      cx + w * 0.16,
      h * 0.54,
      cx + w * 0.24,
      h * 0.72,
      cx + w * 0.26,
      h * 0.86
    )
    ctx.quadraticCurveTo(cx, h * 0.9, cx - w * 0.26, h * 0.86)
    ctx.bezierCurveTo(
      cx - w * 0.24,
      h * 0.72,
      cx - w * 0.16,
      h * 0.54,
      cx - w * 0.13,
      h * 0.38
    )
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    drawAnkh(ctx, cx, h * 0.52, w / 520, isDivine ? '#D4AF37' : '#00F0FF')

    // Subtle floating editorial label at bottom (no box)
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    ctx.font = `600 ${Math.round(w * 0.042)}px "Cinzel", Georgia, serif`
    ctx.fillText(opts.title.toUpperCase(), cx, h * 0.925)

    ctx.fillStyle = muted
    ctx.font = `500 ${Math.round(w * 0.023)}px "Plus Jakarta Sans", monospace`
    ctx.fillText(opts.assetPath, cx, h * 0.962)
  } else {
    // Rich atmospheric card for 360° Gallery or Pos 04 100+ Artwork Slots
    const grad = ctx.createLinearGradient(0, 0, w, h)
    const hueShift = (seed * 19) % 30
    if (isDivine) {
      grad.addColorStop(0, '#FFF7EF')
      grad.addColorStop(0.52, hueShift > 15 ? '#FDE4D4' : '#FCE8C5')
      grad.addColorStop(1, '#F6D8B4')
    } else {
      grad.addColorStop(0, '#070511')
      grad.addColorStop(0.55, hueShift > 15 ? '#160C2E' : '#0B1328')
      grad.addColorStop(1, '#1E0D2E')
    }
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Luminous orb & architectural horizon line
    const orbX = w * (0.3 + ((seed * 37) % 40) / 100)
    const orbY = h * (0.28 + ((seed * 23) % 24) / 100)
    const orb = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, Math.max(w, h) * 0.42)
    if (isDivine) {
      orb.addColorStop(0, 'rgba(246, 211, 101, 0.52)')
      orb.addColorStop(0.5, 'rgba(63, 224, 208, 0.14)')
      orb.addColorStop(1, 'rgba(255, 244, 235, 0)')
    } else {
      orb.addColorStop(0, seed % 2 === 0 ? 'rgba(0, 240, 255, 0.36)' : 'rgba(255, 42, 133, 0.34)')
      orb.addColorStop(0.5, 'rgba(123, 44, 191, 0.24)')
      orb.addColorStop(1, 'rgba(5, 4, 10, 0)')
    }
    ctx.fillStyle = orb
    ctx.fillRect(0, 0, w, h)

    // Subtle geometric temple arch / celestial orbit accent
    ctx.save()
    ctx.strokeStyle = isDivine ? 'rgba(212, 175, 55, 0.45)' : 'rgba(0, 240, 255, 0.36)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 0.44, Math.min(w, h) * 0.26, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = isDivine ? 'rgba(63, 224, 208, 0.35)' : 'rgba(255, 42, 133, 0.32)'
    ctx.beginPath()
    ctx.moveTo(w * 0.08, h * 0.72)
    ctx.lineTo(w * 0.92, h * 0.72)
    ctx.stroke()
    ctx.restore()

    drawAnkh(ctx, w * 0.5, h * 0.43, Math.min(w, h) / 280, primary)

    // Hairline border frame
    ctx.strokeStyle = isDivine ? 'rgba(212, 175, 55, 0.55)' : 'rgba(0, 240, 255, 0.45)'
    ctx.lineWidth = 2
    ctx.strokeRect(8, 8, w - 16, h - 16)

    // Editorial typography
    ctx.textAlign = 'left'
    if (opts.subtitle) {
      ctx.fillStyle = primary
      ctx.font = `600 ${Math.max(11, Math.round(h * 0.044))}px "Plus Jakarta Sans", sans-serif`
      ctx.fillText(opts.subtitle.toUpperCase(), w * 0.07, h * 0.14)
    }

    ctx.fillStyle = ink
    ctx.font = `600 ${Math.max(14, Math.round(h * 0.068))}px "Cinzel", Georgia, serif`
    ctx.fillText(opts.title, w * 0.07, h * 0.83)

    ctx.fillStyle = muted
    ctx.font = `500 ${Math.max(10, Math.round(h * 0.036))}px "Plus Jakarta Sans", monospace`
    ctx.fillText(opts.assetPath, w * 0.07, h * 0.91)
  }

  return canvas
}

export function getFallbackTexture(opts: FallbackTextureOptions): THREE.CanvasTexture {
  const existing = textureCache.get(opts.key)
  if (existing) return existing

  const canvas = renderFallbackCanvas(opts)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 8
  texture.needsUpdate = true

  textureCache.set(opts.key, texture)
  return texture
}

export function getFallbackDataUrl(opts: FallbackTextureOptions): string {
  const existing = dataUrlCache.get(opts.key)
  if (existing) return existing
  const canvas = renderFallbackCanvas(opts)
  const url = canvas.toDataURL('image/png')
  dataUrlCache.set(opts.key, url)
  return url
}

export function disposeFallbackCache(): void {
  textureCache.forEach((tex) => tex.dispose())
  textureCache.clear()
  dataUrlCache.clear()
}

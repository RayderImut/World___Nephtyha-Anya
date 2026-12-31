import * as THREE from 'three'
import { existingAssetSet } from 'virtual:public-assets'
import { resolvePublicPath } from '../store/useAppStore'
import type { RealmMode } from '../types/data'
import { getFallbackDataUrl, getFallbackTexture } from './FallbackTexture'

export interface AssetSpec {
  path: string
  width: number
  height: number
  anchorY: number
  scale: number
  title: string
  subtitle?: string
  variant: 'character' | 'card' | 'pos04'
}

export type SharedAssetKey = 'cover_main'
export type RealmAssetKey =
  | 'dashboard_idle'
  | 'dashboard_click'
  | 'pos00_welcome'
  | 'pos01_card'
  | 'pos03_pose'

/**
 * Paired Divine & Twilight specs share IDENTICAL anchorY & scale so eyes,
 * shoulders, and feet never shift during instant FloatingEclipseSwitch morphs.
 */
export const SHARED_ASSETS: Record<SharedAssetKey, AssetSpec> = {
  cover_main: {
    path: 'assets/shared/cover_main.webp',
    width: 16,
    height: 9,
    anchorY: 0,
    scale: 1.0,
    title: 'Nephthya Anya · Egyptian Queen',
    subtitle: '16:9 TRANSPARENT CGI COVER',
    variant: 'character',
  },
}

export const REALM_ASSETS: Record<RealmMode, Record<RealmAssetKey, AssetSpec>> = {
  divine: {
    dashboard_idle: {
      path: 'assets/divine/dashboard_idle.webp',
      width: 16,
      height: 9,
      anchorY: 0,
      scale: 1.0,
      title: 'Mode Divine · Idle V-Sign',
      subtitle: 'GOLDEN DAWN & SACRED TEMPLE',
      variant: 'character',
    },
    dashboard_click: {
      path: 'assets/divine/dashboard_click.webp',
      width: 16,
      height: 9,
      anchorY: 0,
      scale: 1.0,
      title: 'Mode Divine · Awakening Leap',
      subtitle: '3S TRANSITION POSE',
      variant: 'character',
    },
    pos00_welcome: {
      path: 'assets/divine/pos00_welcome.webp',
      width: 8,
      height: 11,
      anchorY: -0.12,
      scale: 1.0,
      title: 'Sunlit Courtyard Welcome',
      subtitle: 'DIVINE · POS 00',
      variant: 'character',
    },
    pos01_card: {
      path: 'assets/divine/pos01_card.webp',
      width: 4,
      height: 5,
      anchorY: 0,
      scale: 1.0,
      title: 'Pastel Sanctuary Portrait',
      subtitle: 'WINK V-SIGN · POS 01',
      variant: 'character',
    },
    pos03_pose: {
      path: 'assets/divine/pos03_pose.webp',
      width: 7,
      height: 10,
      anchorY: -0.1,
      scale: 1.0,
      title: 'Golden Media Guide',
      subtitle: 'DIVINE · POS 03',
      variant: 'character',
    },
  },
  twilight: {
    dashboard_idle: {
      path: 'assets/twilight/dashboard_idle.webp',
      width: 16,
      height: 9,
      anchorY: 0,
      scale: 1.0,
      title: 'Mode Twilight · Cheek Rest',
      subtitle: 'OBSIDIAN ECLIPSE & RUINS',
      variant: 'character',
    },
    dashboard_click: {
      path: 'assets/twilight/dashboard_click.webp',
      width: 16,
      height: 9,
      anchorY: 0,
      scale: 1.0,
      title: 'Mode Twilight · Eclipse Grasp',
      subtitle: '3S TRANSITION POSE',
      variant: 'character',
    },
    pos00_welcome: {
      path: 'assets/twilight/pos00_welcome.webp',
      width: 8,
      height: 11,
      anchorY: -0.12,
      scale: 1.0,
      title: 'Obsidian Ruins Welcome',
      subtitle: 'TWILIGHT · POS 00',
      variant: 'character',
    },
    pos01_card: {
      path: 'assets/twilight/pos01_card.webp',
      width: 4,
      height: 5,
      anchorY: 0,
      scale: 1.0,
      title: 'Corrupted Mirror Portrait',
      subtitle: 'CORRUPTED GAZE · POS 01',
      variant: 'character',
    },
    pos03_pose: {
      path: 'assets/twilight/pos03_pose.webp',
      width: 7,
      height: 10,
      anchorY: -0.1,
      scale: 1.0,
      title: 'Cyber Vortex Challenge',
      subtitle: 'TWILIGHT · POS 03',
      variant: 'character',
    },
  },
}

const loadedTextureCache = new Map<string, THREE.Texture>()
const sharedLoader = new THREE.TextureLoader()

export function normalizeAssetPath(relPath: string): string {
  return relPath.replace(/^\/+/, '')
}

export function hasRealAsset(relPath: string): boolean {
  return existingAssetSet.has(normalizeAssetPath(relPath))
}

export function resolveTexture(
  relPath: string,
  realm: RealmMode,
  variant: 'character' | 'card' | 'pos04',
  title: string,
  subtitle?: string,
  seed?: number,
  manager?: THREE.LoadingManager
): THREE.Texture {
  const clean = normalizeAssetPath(relPath)

  if (hasRealAsset(clean)) {
    const cached = loadedTextureCache.get(clean)
    if (cached) return cached

    const loader = manager ? new THREE.TextureLoader(manager) : sharedLoader
    const tex = loader.load(resolvePublicPath(clean))
    tex.colorSpace = THREE.SRGBColorSpace
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.anisotropy = 16
    loadedTextureCache.set(clean, tex)
    return tex
  }

  return getFallbackTexture({
    key: `${realm}:${variant}:${clean}`,
    realm,
    variant,
    title,
    subtitle,
    assetPath: `/public/${clean}`,
    seed,
  })
}

export function resolveImageSrc(
  relPath: string,
  realm: RealmMode,
  variant: 'character' | 'card' | 'pos04',
  title: string,
  subtitle?: string,
  seed?: number
): string {
  const clean = normalizeAssetPath(relPath)
  if (hasRealAsset(clean)) {
    return resolvePublicPath(clean)
  }
  return getFallbackDataUrl({
    key: `${realm}:${variant}:${clean}`,
    realm,
    variant,
    title,
    subtitle,
    assetPath: `/public/${clean}`,
    seed,
  })
}

export function getCostumeSpec(realm: RealmMode, index: number): AssetSpec {
  return {
    path: `assets/${realm}/pos02_costumes/costume_${index}.webp`,
    width: 2,
    height: 3,
    anchorY: -0.08,
    scale: 1.0,
    title: `${realm === 'divine' ? 'Divine' : 'Twilight'} Costume #${index}`,
    subtitle: `HALL OF COSTUMES · 0${index}`,
    variant: 'character',
  }
}

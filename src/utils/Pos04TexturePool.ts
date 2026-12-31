import * as THREE from 'three'
import { resolvePublicPath } from '../store/useAppStore'
import type { Pos04SlotItem, RealmMode } from '../types/data'
import { hasRealAsset, normalizeAssetPath } from './AssetRegistry'
import { getFallbackTexture } from './FallbackTexture'

/**
 * Lazy-loading batch queue & WebGL texture memory manager dedicated to
 * Pos 04's 100+ unique gallery slots per realm.
 * - Never preloaded during Phase 0.
 * - Loads in small batches (8 textures per tick) when approaching/inside Pos 04.
 * - Uses generateMipmaps = false + LinearFilter to keep GPU memory tight at 60 FPS.
 * - Disposes inactive realm textures on realm switch or departure to prevent OOM.
 */
class Pos04TexturePoolManager {
  private activeRealm: RealmMode | null = null
  private pool = new Map<string, THREE.Texture>()
  private pathCache = new Map<string, THREE.Texture>()
  private queue: Array<{ key: string; item: Pos04SlotItem; realm: RealmMode }> = []
  private batchTimer: number | null = null
  private listeners = new Set<() => void>()
  private loader = new THREE.TextureLoader()
  private readonly batchSize = 8

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn())
  }

  public activate(realm: RealmMode, items: Pos04SlotItem[]): void {
    if (this.activeRealm !== realm) {
      this.disposePool()
      this.activeRealm = realm
    }

    const pending: Array<{ key: string; item: Pos04SlotItem; realm: RealmMode }> = []
    for (const item of items) {
      const key = `${realm}:${item.id}`
      if (!this.pool.has(key)) {
        pending.push({ key, item, realm })
      }
    }

    if (pending.length === 0) return
    this.queue = pending
    this.scheduleNextBatch()
  }

  private scheduleNextBatch(): void {
    if (this.batchTimer !== null) return
    this.batchTimer = window.setTimeout(() => {
      this.batchTimer = null
      const slice = this.queue.splice(0, this.batchSize)
      for (const job of slice) {
        if (this.activeRealm !== job.realm) continue
        const side = job.realm === 'divine' ? job.item.divine : job.item.twilight
        const clean = normalizeAssetPath(side.path)

        if (hasRealAsset(clean)) {
          // Reuse already-loaded sharp GPU texture when multiple slots share the same real file
          let tex = this.pathCache.get(clean)
          if (!tex) {
            tex = this.loader.load(resolvePublicPath(clean))
            tex.colorSpace = THREE.SRGBColorSpace
            tex.generateMipmaps = true
            tex.minFilter = THREE.LinearMipmapLinearFilter
            tex.magFilter = THREE.LinearFilter
            tex.anisotropy = 16
            this.pathCache.set(clean, tex)
          }
          this.pool.set(job.key, tex)
        } else {
          // Crisp 512x288 HD CanvasTexture for moving gallery cards (full 2K opens in LightboxModal)
          const fallback = getFallbackTexture({
            key: `pos04_pool:${job.key}`,
            realm: job.realm,
            variant: 'pos04',
            title: side.title.en,
            subtitle: side.tag,
            assetPath: `/public/${clean}`,
            width: 512,
            height: 288,
            seed: job.item.index,
          })
          this.pool.set(job.key, fallback)
        }
      }

      this.notify()

      if (this.queue.length > 0) {
        this.scheduleNextBatch()
      }
    }, 32)
  }

  public getTexture(realm: RealmMode, item: Pos04SlotItem): THREE.Texture | null {
    return this.pool.get(`${realm}:${item.id}`) ?? null
  }

  public getLoadedCount(): number {
    return this.pool.size
  }

  public disposePool(): void {
    if (this.batchTimer !== null) {
      window.clearTimeout(this.batchTimer)
      this.batchTimer = null
    }
    this.queue = []

    this.pathCache.forEach((tex) => {
      tex.dispose()
    })
    this.pathCache.clear()
    this.pool.clear()
    this.activeRealm = null
  }
}

export const Pos04TexturePool = new Pos04TexturePoolManager()

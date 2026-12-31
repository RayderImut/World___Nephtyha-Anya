/**
 * Persistent browser-local IndexedDB storage for recorded 3D POV videos.
 * Stores video Blobs + metadata (mode, duration, timestamp, size, format) across reloads.
 */

export interface SavedVideoRecord {
  id: string
  mode: 'divine' | 'twilight' | 'mixed'
  durationSec: number
  createdAt: number
  sizeBytes: number
  ext: 'mp4' | 'webm'
  mimeType: string
  filename: string
  blob: Blob
}

const DB_NAME = 'nephthya_pov_library'
const STORE_NAME = 'videos'
const DB_VERSION = 1

function openVideoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open Video DB'))
  })
}

export async function saveVideoRecord(record: SavedVideoRecord): Promise<void> {
  const db = await openVideoDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save video'))
  })
}

export async function listVideoRecords(): Promise<SavedVideoRecord[]> {
  try {
    const db = await openVideoDB()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).getAll()
      req.onsuccess = () => {
        const rows = (req.result as SavedVideoRecord[]) ?? []
        rows.sort((a, b) => b.createdAt - a.createdAt)
        resolve(rows)
      }
      req.onerror = () => reject(req.error ?? new Error('Failed to list videos'))
    })
  } catch {
    return []
  }
}

export async function deleteVideoRecord(id: string): Promise<void> {
  const db = await openVideoDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete video'))
  })
}

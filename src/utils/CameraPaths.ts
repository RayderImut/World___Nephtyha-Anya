import * as THREE from 'three'
import type { RealmMode, StationIndex } from '../types/data'

/**
 * Dual-Curve 3D Camera Rail Architecture:
 * - Two completely separate closed CatmullRomCurve3 splines (24 control points = 8 segments x 3).
 * - Evaluating curve.getPoint(k / 8) lands pinpoint on Station Pos 0k (k = 0..7).
 * - Every station stage is positioned dynamically from its realm camera anchor.
 */

export const DIVINE_CONTROL_POINTS: THREE.Vector3[] = [
  // Pos 00 (0/24): Sunlit Welcome Courtyard (after +Y launch from Dashboard)
  new THREE.Vector3(0, 12, 0),
  // 00 -> 01: Maju lurus jauh ke depan (-Z)
  new THREE.Vector3(0, 12, -32),
  new THREE.Vector3(0, 12, -64),

  // Pos 01 (3/24): Pastel Sanctuary
  new THREE.Vector3(0, 12, -96),
  // 01 -> 02: Maju lurus, lalu naik ke atas jauh (+Y), lalu maju lurus lagi
  new THREE.Vector3(0, 12, -132),
  new THREE.Vector3(0, 48, -162),

  // Pos 02 (6/24): Solar Obelisk & Hall of Costumes
  new THREE.Vector3(0, 48, -196),
  // 02 -> 03: Maju lurus lalu turun sedikit (-Y)
  new THREE.Vector3(0, 48, -234),
  new THREE.Vector3(0, 40, -260),

  // Pos 03 (9/24): Golden Media Vortex
  new THREE.Vector3(0, 38, -284),
  // 03 -> 04: Naik jauh (+Y) lalu maju sedikit menuju gerbang Dashboard Pos 04
  new THREE.Vector3(0, 68, -292),
  new THREE.Vector3(0, 82, -305),

  // Pos 04 (12/24): Gate of The Lotus Reflective Chamber
  new THREE.Vector3(0, 82, -318),
  // 04 -> 05: Belok kiri (-X), maju jauh, lalu belok kiri
  new THREE.Vector3(-44, 82, -330),
  new THREE.Vector3(-64, 82, -396),

  // Pos 05 (15/24): Chronos Sundial
  new THREE.Vector3(-108, 82, -424),
  // 05 -> 06: Maju jauh lalu belok kanan (+X)
  new THREE.Vector3(-108, 82, -486),
  new THREE.Vector3(-48, 82, -508),

  // Pos 06 (18/24): Sacred Archive (Mummy's Nexus)
  new THREE.Vector3(0, 82, -518),
  // 06 -> 07: Naik tinggi (+Y) lalu maju sedikit
  new THREE.Vector3(0, 124, -525),
  new THREE.Vector3(0, 134, -536),

  // Pos 07 (21/27): The Offering Altar
  new THREE.Vector3(0, 134, -548),
  // 07 -> 08: Meroket tinggi 5x lipat ke atas (+180Y) menuju Solar Cinema Sanctuary
  new THREE.Vector3(0, 214, -558),
  new THREE.Vector3(0, 294, -578),

  // Pos 08 (24/27): Solar Cinema Sanctuary (High-Altitude Giant 9:16 Video Stage)
  new THREE.Vector3(0, 314, -604),
  // Loop 08 -> 00: Jatuh menukik jauh dari ketinggian langsung mendarat presisi ke Pos 00
  new THREE.Vector3(0, 248, -390),
  new THREE.Vector3(0, 96, -120),
]

export const TWILIGHT_CONTROL_POINTS: THREE.Vector3[] = [
  // Pos 00 (0/27): Obsidian Welcome Ruins (after +Y launch from Dashboard)
  new THREE.Vector3(0, 12, 0),
  // 00 -> 01: Jatuh jauh ke bawah (-Y) lalu maju sedikit
  new THREE.Vector3(0, -28, -8),
  new THREE.Vector3(0, -36, -22),

  // Pos 01 (3/27): Fractured Mirror Hall
  new THREE.Vector3(0, -36, -38),
  // 01 -> 02: Maju jauh lurus ke depan (-Z)
  new THREE.Vector3(0, -36, -78),
  new THREE.Vector3(0, -36, -118),

  // Pos 02 (6/27): Corrupted Obelisk & Hall of Costumes
  new THREE.Vector3(0, -36, -158),
  // 02 -> 03: Jatuh ke bawah (-Y) lalu maju sedikit ke depan
  new THREE.Vector3(0, -68, -166),
  new THREE.Vector3(0, -72, -180),

  // Pos 03 (9/27): Cyber Media Vortex
  new THREE.Vector3(0, -72, -194),
  // 03 -> 04: Naik sangat jauh (5x lipat lebih tinggi, +174Y) lalu maju sedikit ke gerbang Pos 04
  new THREE.Vector3(0, 28, -200),
  new THREE.Vector3(0, 102, -212),

  // Pos 04 (12/27): Gate of The Obsidian Reflective Chamber
  new THREE.Vector3(0, 102, -228),
  // 04 -> 05: Maju sedikit lalu belok kanan (+X)
  new THREE.Vector3(18, 102, -244),
  new THREE.Vector3(54, 102, -260),

  // Pos 05 (15/27): Eclipse Sundial
  new THREE.Vector3(82, 102, -272),
  // 05 -> 06: Maju sedikit lalu belok kiri jauh (-X)
  new THREE.Vector3(82, 102, -296),
  new THREE.Vector3(-18, 102, -314),

  // Pos 06 (18/27): Forbidden Archive (Mummy's Nexus)
  new THREE.Vector3(-76, 102, -328),
  // 06 -> 07: Naik jauh (+Y) lalu maju sedikit langsung masuk ke Pos 07
  new THREE.Vector3(-76, 146, -336),
  new THREE.Vector3(-76, 156, -348),

  // Pos 07 (21/27): The Twilight Offering Altar
  new THREE.Vector3(-76, 156, -360),
  // 07 -> 08: Meroket tinggi 5x lipat ke atas (+180Y) menuju Eclipse Cinema Abyss
  new THREE.Vector3(-76, 236, -370),
  new THREE.Vector3(-76, 316, -390),

  // Pos 08 (24/27): Eclipse Cinema Abyss (High-Altitude Giant 9:16 Video Stage)
  new THREE.Vector3(-76, 336, -416),
  // Loop 08 -> 00: Jatuh menukik jauh dari ketinggian langsung mendarat presisi ke Pos 00
  new THREE.Vector3(-48, 256, -260),
  new THREE.Vector3(-12, 98, -82),
]

export const divineCameraCurve = new THREE.CatmullRomCurve3(
  DIVINE_CONTROL_POINTS,
  true,
  'catmullrom',
  0.35
)

export const twilightCameraCurve = new THREE.CatmullRomCurve3(
  TWILIGHT_CONTROL_POINTS,
  true,
  'catmullrom',
  0.35
)

export function getCameraCurve(realm: RealmMode): THREE.CatmullRomCurve3 {
  return realm === 'divine' ? divineCameraCurve : twilightCameraCurve
}

export function getStationCameraAnchor(realm: RealmMode, index: StationIndex): THREE.Vector3 {
  const pts = realm === 'divine' ? DIVINE_CONTROL_POINTS : TWILIGHT_CONTROL_POINTS
  return pts[index * 3].clone()
}

export function getPos04InteriorCameraAnchor(realm: RealmMode): THREE.Vector3 {
  const gate = getStationCameraAnchor(realm, 4)
  return new THREE.Vector3(gate.x, gate.y, gate.z - 24)
}

/**
 * Station stage anchor sits directly in front (-Z) of each station's camera anchor
 * so every station frames cleanly with zero path collisions.
 */
export function getStationStageAnchor(realm: RealmMode, index: StationIndex): THREE.Vector3 {
  const cam = getStationCameraAnchor(realm, index)
  const zOffset = index === 4 ? -24 : index === 8 ? -16.0 : -12.5
  return new THREE.Vector3(cam.x, cam.y, cam.z + zOffset)
}

const QUAT_FORWARD = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0, 'YXZ'))
const _scratchTangent = new THREE.Vector3()
const _scratchEuler = new THREE.Euler(0, 0, 0, 'YXZ')
const _scratchQuatA = new THREE.Quaternion()

export interface CameraSample {
  position: THREE.Vector3
  quaternion: THREE.Quaternion
  nearestPos: StationIndex
  loopPortalIntensity: number
}

export function sampleCameraState(
  realm: RealmMode,
  tNormRaw: number,
  outPos = new THREE.Vector3(),
  outQuat = new THREE.Quaternion()
): CameraSample {
  const tNorm = ((tNormRaw % 1) + 1) % 1
  const curve = getCameraCurve(realm)
  curve.getPoint(tNorm, outPos)

  const scaled = tNorm * 9
  const seg = Math.min(Math.floor(scaled), 8)
  const local = scaled - seg
  const nearestPos = (Math.round(scaled) % 9) as StationIndex

  let loopPortalIntensity = 0

  if (seg === 8) {
    // High-Altitude Sky-Drop (Pos 08 -> Pos 00): Dramatic downward plunge with crisp, level POV landing at Pos 00
    const diveEnvelope = Math.sin(local * Math.PI)
    const pitch = -0.34 * diveEnvelope
    const yaw = (realm === 'divine' ? 0.04 : -0.06) * diveEnvelope
    const roll = (realm === 'divine' ? 0.05 : -0.06) * diveEnvelope
    _scratchEuler.set(pitch, yaw, roll, 'YXZ')
    outQuat.setFromEuler(_scratchEuler)
    loopPortalIntensity = diveEnvelope * 0.72
  } else {
    // Gentle cinematic bank & pitch following tangent mid-flight, settling to crisp -Z at stations
    curve.getTangent(tNorm, _scratchTangent)
    const flightEnvelope = Math.sin(local * Math.PI)
    const pitch = THREE.MathUtils.clamp(_scratchTangent.y * 0.42, -0.34, 0.34) * flightEnvelope
    const yaw = THREE.MathUtils.clamp(-_scratchTangent.x * 0.28, -0.32, 0.32) * flightEnvelope
    const roll = THREE.MathUtils.clamp(-_scratchTangent.x * 0.08, -0.1, 0.1) * flightEnvelope

    _scratchEuler.set(pitch, yaw, roll, 'YXZ')
    _scratchQuatA.setFromEuler(_scratchEuler)
    outQuat.copy(QUAT_FORWARD).slerp(_scratchQuatA, 0.85)
  }

  return {
    position: outPos,
    quaternion: outQuat,
    nearestPos,
    loopPortalIntensity,
  }
}

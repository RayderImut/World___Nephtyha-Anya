import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import type { StationIndex } from '../../../types/data'
import { getStationStageAnchor } from '../../../utils/CameraPaths'

export function circularDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 1
  return Math.min(d, 1 - d)
}

interface StationFocusGroupProps {
  index: StationIndex
  children: React.ReactNode
}

/**
 * Strict Non-Overlapping Spatial Station Isolation (Pos 00 - Pos 07):
 * - Distance between adjacent stations on [0, 1) is 1/8 = 0.125 (midpoint = 0.0625).
 * - HIDE_RADIUS is strictly < 0.0625 (0.056), guaranteeing NO TWO STATIONS are ever
 *   visible at the same time. Visitors must travel into another Pos to reveal its world.
 */
const FULL_RADIUS = 0.036
const HIDE_RADIUS = 0.056

export function StationFocusGroup({ index, children }: StationFocusGroupProps) {
  const groupRef = useRef<THREE.Group>(null)
  const revealRef = useRef(index === 0 ? 1 : 0)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const anchor = useMemo(() => getStationStageAnchor(activeRealm, index), [activeRealm, index])
  const targetT = index / 8

  useFrame((_, rawDelta) => {
    const group = groupRef.current
    if (!group) return
    const dt = Math.min(rawDelta, 0.05)
    const st = useAppStore.getState()

    if (st.isInsidePos04) {
      const showPos04 = index === 4
      group.visible = showPos04
      if (showPos04) group.scale.setScalar(1)
      return
    }

    const dist = circularDist(st.scrollProgress, targetT)
    let targetReveal = 0
    if (dist <= FULL_RADIUS) {
      targetReveal = 1
    } else if (dist < HIDE_RADIUS) {
      const norm = 1 - (dist - FULL_RADIUS) / (HIDE_RADIUS - FULL_RADIUS)
      targetReveal = norm * norm * (3 - 2 * norm)
    } else {
      targetReveal = 0
    }

    revealRef.current = THREE.MathUtils.damp(revealRef.current, targetReveal, 11, dt)

    // Hard cut once outside HIDE_RADIUS so neighboring stations never bleed into sightlines
    if (dist >= HIDE_RADIUS || revealRef.current <= 0.01) {
      group.visible = false
      return
    }

    group.visible = true
    const scale = 0.86 + revealRef.current * 0.14
    group.scale.setScalar(scale)
  })

  return (
    <group ref={groupRef} position={anchor} visible={index === 0}>
      {children}
    </group>
  )
}

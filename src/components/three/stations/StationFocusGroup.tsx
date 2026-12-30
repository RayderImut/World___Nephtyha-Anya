import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../../store/useAppStore'
import type { StationIndex } from '../../../types/data'
import { getStationStageAnchor } from '../../../utils/CameraPaths'

function circularDist(a: number, b: number): number {
  const d = Math.abs(a - b) % 1
  return Math.min(d, 1 - d)
}

interface StationFocusGroupProps {
  index: StationIndex
  children: React.ReactNode
}

/**
 * Dynamically anchors each station to its active realm's CatmullRomCurve3 waypoint
 * and smoothly isolates visibility so distant stations stay clean & fast.
 */
export function StationFocusGroup({ index, children }: StationFocusGroupProps) {
  const groupRef = useRef<THREE.Group>(null)
  const activeRealm = useAppStore((s) => s.activeRealm)
  const anchor = useMemo(() => getStationStageAnchor(activeRealm, index), [activeRealm, index])
  const targetT = index / 8

  useFrame(() => {
    const group = groupRef.current
    if (!group) return
    const st = useAppStore.getState()

    if (st.isInsidePos04) {
      group.visible = index === 4
      return
    }

    const dist = circularDist(st.scrollProgress, targetT)
    group.visible = dist < 0.145 || st.currentPos === index
  })

  return (
    <group ref={groupRef} position={anchor}>
      {children}
    </group>
  )
}

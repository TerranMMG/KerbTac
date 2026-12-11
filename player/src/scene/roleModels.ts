import type * as THREE from 'three'
import { makeVesselVariant, type ProceduralVessel } from './proceduralVessels'

const roles = {
  'air.fighter': 'fighter',
  'air.support': 'fighter',
  'air.rotary': 'rotary',
  'sea.ship': 'ship',
  'ground.radar': 'radar',
  'ground.launcher': 'launcher',
  'ground.sam': 'combined',
  'ground.vehicle': 'rover',
  'ground.structure': 'base',
  'space.rocket': 'rocket',
  'space.stage': 'stage',
  'space.fairing': 'fairing',
  'space.vessel': 'craft',
  'space.probe': 'probe',
  'space.relay': 'relay',
  'space.station': 'station',
  debris: 'debris',
} as const satisfies Record<string, ProceduralVessel>

export type BuiltInRole = keyof typeof roles
export const BUILT_IN_ROLES = Object.keys(roles) as readonly BuiltInRole[]

export function isBuiltInRole(role: string): role is BuiltInRole {
  return Object.hasOwn(roles, role)
}

export function createRoleMarker(role: string, material: THREE.Material): THREE.Group | null {
  if (!isBuiltInRole(role)) return null
  const group = makeVesselVariant(roles[role], material)
  group.userData.role = role
  return group
}

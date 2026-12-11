import * as THREE from 'three'
import type { Replay } from '../format/types'
import { bodyFrameAt } from '../playback/body'
import { latLonAltToBF, renderAltitude } from '../playback/math'
import { eventBound, replayEventIndex } from '../playback/selection'
import { sampleVessel } from '../playback/track'
import { bfToRenderWorld } from './renderFrame'

export const HIT_MARKER_LIFE_SECONDS = 0.6

type HitMesh = THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>

export interface HitMarkers {
  group: THREE.Group
  markers: { ut: number; mesh: HitMesh }[]
  active: HitMesh[]
  dispose(): void
}

export function createHitMarkers(replay: Replay): HitMarkers | null {
  const hits = replayEventIndex(replay).forVessel(null).filter(event => event.type === 'hit')
  if (hits.length === 0) return null

  const vessels = new Map(replay.vessels.map(vessel => [vessel.id, vessel]))
  const frameUt = replay.manifest.session.ut0 ?? replay.startUt
  const group = new THREE.Group()
  const markers: HitMarkers['markers'] = []
  let geometry: THREE.SphereGeometry | undefined
  for (const event of hits) {
    const victim = vessels.get(event.target ?? event.vessel ?? '')
    if (!victim) continue
    const state = sampleVessel(victim, event.ut, replay.bodies)
    const eventBody = event.body ?? state?.body ?? victim.body
    const useEventPosition = (!state || state.clampedStart || state.clampedEnd) &&
      event.lat != null && event.lon != null && event.alt != null && replay.bodies.has(eventBody)
    const bodyName = useEventPosition ? eventBody : state?.body ?? victim.body
    const body = replay.bodies.get(bodyName)
    const lat = useEventPosition ? event.lat : state?.lat
    const lon = useEventPosition ? event.lon : state?.lon
    const alt = useEventPosition ? event.alt : state && renderAltitude(state.alt, state.agl)
    if (!body || lat == null || lon == null || alt == null) continue

    const bf = latLonAltToBF(lat, lon, alt, body.radius)
    const world = bfToRenderWorld(bodyFrameAt(replay, bodyName, frameUt), bf)
    const mesh = new THREE.Mesh(geometry ??= new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({
      color: 0xffd24a, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
    }))
    mesh.position.set(world.x, world.y, world.z)
    mesh.visible = false
    mesh.renderOrder = 10
    mesh.name = 'hit-sphere'
    group.add(mesh)
    markers.push({ ut: event.ut, mesh })
  }

  if (markers.length === 0) return null
  return {
    group, markers, active: [],
    dispose() {
      group.removeFromParent()
      geometry?.dispose()
      for (const { mesh } of markers) mesh.material.dispose()
    },
  }
}

export function updateHitMarkers(
  layer: HitMarkers, ut: number, enabled: boolean, worldRadius: (position: THREE.Vector3) => number,
): void {
  for (const mesh of layer.active) mesh.visible = false
  layer.active.length = 0
  if (!enabled) return

  const start = eventBound(layer.markers, marker => marker.ut <= ut - HIT_MARKER_LIFE_SECONDS)
  for (let i = start; i < layer.markers.length; i++) {
    const { mesh, ut: hitUt } = layer.markers[i]
    if (hitUt > ut) break
    const progress = (ut - hitUt) / HIT_MARKER_LIFE_SECONDS
    mesh.scale.setScalar(worldRadius(mesh.position) * (0.5 + progress))
    mesh.material.opacity = 0.55 * (1 - progress)
    mesh.visible = true
    layer.active.push(mesh)
  }
}

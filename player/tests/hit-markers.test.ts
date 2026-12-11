import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { parseArchive } from '../src/format/validate'
import { bodyFrameAt } from '../src/playback/body'
import { latLonAltToBF, renderAltitude } from '../src/playback/math'
import { sampleVessel } from '../src/playback/track'
import { createHitMarkers, HIT_MARKER_LIFE_SECONDS, updateHitMarkers } from '../src/scene/hitMarkers'
import { bfToRenderWorld } from '../src/scene/renderFrame'
import { buildArchive, defaultManifest, sampleColumns, VESSEL_ID } from './helpers/archive'

function recording(victim = VESSEL_ID, eventFields = {}) {
  const manifest = defaultManifest()
  return parseArchive(buildArchive({
    manifest: { ...manifest, session: { ...(manifest.session as object), ut0: 0, startUt: 0 } },
    track: { segments: [{ index: 0, kind: 'flight', body: 'Kerbin', startUt: 59,
      endUt: 61, source: 'active', samples: sampleColumns([59, 60, 61]) }] },
    events: [{ ut: 60, type: 'hit', vessel: victim, ...eventFields }],
  }))
}

it('uses complete hit coordinates when the victim track ends before the hit', () => {
  const replay = recording(VESSEL_ID, { ut: 62, body: 'Kerbin', lat: 1, lon: 2, alt: 100 })
  const markers = createHitMarkers(replay)!
  const bf = latLonAltToBF(1, 2, 100, 600000)
  const { x, y, z } = bfToRenderWorld(bodyFrameAt(replay, 'Kerbin', 0), bf)
  expect(markers.markers[0].mesh.position.distanceTo(new Vector3(x, y, z))).toBeLessThan(1e-3)
  markers.dispose()
})
it('expands and fades a yellow hit sphere, including when seeking backward', () => {
  const markers = createHitMarkers(recording())!
  const [marker] = markers.markers
  updateHitMarkers(markers, 60, true, () => 10)
  const initialScale = marker.mesh.scale.x
  const initialOpacity = marker.mesh.material.opacity
  expect(marker.mesh.material.color.getHex()).toBe(0xffd24a)
  expect(marker.mesh.material.transparent).toBe(true)
  expect(marker.mesh.visible).toBe(true)
  updateHitMarkers(markers, 60.3, true, () => 10)
  expect(marker.mesh.scale.x).toBeGreaterThan(initialScale)
  expect(marker.mesh.material.opacity).toBeLessThan(initialOpacity)
  updateHitMarkers(markers, 60 + HIT_MARKER_LIFE_SECONDS + 0.01, true, () => 10)
  expect(marker.mesh.visible).toBe(false)
  updateHitMarkers(markers, 60.1, true, () => 10)
  expect(marker.mesh.visible).toBe(true)
  updateHitMarkers(markers, 60.1, false, () => 10)
  expect(marker.mesh.visible).toBe(false)
  markers.dispose()
})

it('omits hit markers when there are no hits or no victim', () => {
  expect(createHitMarkers(parseArchive(buildArchive()))).toBeNull()
  expect(createHitMarkers(recording('missing'))).toBeNull()
})

it('freezes the victim position at hit time in the replay frame even on rotating Kerbin', () => {
  const replay = recording()
  const hit = sampleVessel(replay.vessels[0], 60, replay.bodies)!
  const bf = latLonAltToBF(hit.lat, hit.lon, renderAltitude(hit.alt, hit.agl), 600000)
  const { x, y, z } = bfToRenderWorld(bodyFrameAt(replay, 'Kerbin', 0), bf)
  const markers = createHitMarkers(replay)!
  const position = markers.markers[0].mesh.position
  expect(position.distanceTo(new Vector3(x, y, z))).toBeLessThan(1e-3)
  const initial = position.clone()
  updateHitMarkers(markers, 60.3, true, () => 10)
  expect(position.equals(initial)).toBe(true)
  markers.dispose()
})

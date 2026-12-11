import { expect, it } from 'vitest'
import { parseArchive } from '../src/format/validate'
import { replayFrameAt } from '../src/playback/selection'
import { buildArchive, defaultManifest, sampleColumns, VESSEL_ID } from './helpers/archive'

it('preserves optional actor guidance on the corresponding vessel', () => {
  const samples = sampleColumns([100, 100.1])
  const replay = parseArchive(buildArchive({
    manifest: { ...defaultManifest(), formatRevision: 5, actors: 'actors.json' },
    extraEntries: {
      'actors.json': new TextEncoder().encode(JSON.stringify({ actors: [
        { id: 'guided', guidance: 'heat', samples },
        { id: 'legacy', samples },
      ] })),
    },
  }))
  expect(replay.actors.map(actor => actor.guidance)).toEqual(['heat', null])
  expect(replay.vessels.filter(vessel => vessel.transient).map(vessel => vessel.guidance))
    .toEqual(['heat', null])
})

it('parses weapon selection and clearing events without an unknown event warning', () => {
  const replay = parseArchive(buildArchive({
    manifest: { ...defaultManifest(), formatRevision: 5 },
    events: [
      { ut: 100, type: 'weapon_change', vessel: VESSEL_ID, weapon: 'M230' },
      { ut: 100.1, type: 'weapon_change', vessel: VESSEL_ID },
    ],
  }))
  const vessel = replay.vessels[0]
  expect(replay.warnings.map(warning => warning.code)).not.toContain('unknownEventType')
  expect(replayFrameAt(replay, 100).weapon(vessel)).toBe('M230')
  expect(replayFrameAt(replay, 100.1).weapon(vessel)).toBeNull()
})

import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { readArchive } from '../src/format/parse'
import { parseArchive } from '../src/format/validate'
import { writeReplayWithModels } from '../src/format/writeModels'
import { CustomModelRegistry, parseCustomGeometry } from '../src/scene/customModels'
import { ModelMenuState, mountModelMenu } from '../src/ui/modelMenu'
import { renderShell } from '../src/ui/shell'
import { buildArchive, defaultManifest, sampleColumns } from './helpers/archive'

const obj = 'v 0 0 0\nv 2 0 0\nv 0 1 0\nf 1 2 3\n'
const vessel = parseArchive(buildArchive()).vessels[0]!

describe('model menu', () => {
  it('can save a built-in override without a custom mesh', () => {
    const state = new ModelMenuState([vessel], new CustomModelRegistry())
    state.setRole(vessel.id, 'sea.ship')
    expect(state.canSave).toBe(true)
    expect(state.roleSnapshot()).toEqual([{ vesselId: vessel.id, modelRole: 'sea.ship' }])
  })

  it('can save after clearing the last embedded override', () => {
    const state = new ModelMenuState([vessel], new CustomModelRegistry(), new Map(),
      new Map([[vessel.id, 'air.fighter']]))
    state.setRole(vessel.id, null)
    expect(state.role(vessel.id)).toBeNull()
    expect(state.roleSnapshot()).toEqual([])
    expect(state.canSave).toBe(true)
  })

  it('exposes a separate model menu in the player shell', () => {
    expect(renderShell()).toContain('id="btn-models"')
  })

  it('opens the real panel and returns keyboard focus to its opener on Escape', async () => {
    const root = document.createElement('div')
    root.innerHTML = renderShell()
    document.body.append(root)
    try {
      const opener = root.querySelector<HTMLButtonElement>('#btn-models')!
      const panel = root.querySelector<HTMLElement>('#models-panel')!
      const close = root.querySelector<HTMLButtonElement>('#models-close')!
      const menu = mountModelMenu(panel, opener, async () => undefined, () => {}, () => {}, () => {})
      menu.setState(new ModelMenuState([vessel], new CustomModelRegistry()))

      expect(panel.inert).toBe(true)
      await userEvent.click(opener)
      expect(panel.inert).toBe(false)
      expect(opener.getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(close)
      expect(panel.querySelector('.model-row')?.getAttribute('data-vessel-id')).toBe(vessel.id)

      await userEvent.keyboard('{Escape}')
      expect(panel.inert).toBe(true)
      expect(opener.getAttribute('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(opener)
    } finally {
      root.remove()
    }
  })

  it('sets and clears the built-in model from the row selector', () => {
    const root = document.createElement('div')
    root.innerHTML = renderShell()
    document.body.append(root)
    try {
      const opener = root.querySelector<HTMLButtonElement>('#btn-models')!
      const panel = root.querySelector<HTMLElement>('#models-panel')!
      const state = new ModelMenuState([vessel], new CustomModelRegistry())
      const menu = mountModelMenu(panel, opener, async () => undefined, () => {}, () => {}, () => {})
      menu.setState(state)
      opener.click()
      const select = panel.querySelector('select')!
      for (const value of ['sea.ship', '']) {
        select.value = value
        select.dispatchEvent(new Event('change'))
        expect(state.role(vessel.id)).toBe(value || null)
      }
    } finally {
      root.remove()
    }
  })

  it('does not list debris or transient actors', () => {
    const state = new ModelMenuState([
      vessel,
      { ...vessel, id: 'wreck', type: 'Debris' },
      { ...vessel, id: 'fragment', modelRole: 'debris' },
      { ...vessel, id: 'actor', transient: true },
    ], new CustomModelRegistry())
    expect(state.vessels.map(item => item.id)).toEqual([vessel.id])
  })

  it('can reset an embedded actor override to Auto without losing another vessel’s mesh', async () => {
    const modelBytes = new TextEncoder().encode(obj)
    const src = readArchive(buildArchive({
      manifest: { ...defaultManifest(), formatRevision: 5, actors: 'actors.json' },
      extraEntries: {
        'actors.json': new TextEncoder().encode(JSON.stringify({
          actors: [{ id: 'actor', samples: sampleColumns([100, 100.1]) }],
        })),
      },
    }))
    const archive = await writeReplayWithModels(src, {
      version: 1,
      models: [{ vesselId: vessel.id, file: 'shape.obj', scale: 1, rotation: [0, 0, 0], offset: [0, 0, 0] }],
      roles: [{ vesselId: 'actor', modelRole: 'sea.ship' }],
    }, new Map([['shape.obj', modelBytes]]))
    const replay = parseArchive(archive)
    const binding = replay.models[0]!
    const registry = new CustomModelRegistry()
    registry.setCustomModel(vessel.id, parseCustomGeometry(binding.file, modelBytes), binding)
    const state = new ModelMenuState(replay.vessels, registry, replay.modelFiles, replay.roleOverrides)
    const root = document.createElement('div')
    root.innerHTML = renderShell()
    document.body.append(root)
    try {
      const opener = root.querySelector<HTMLButtonElement>('#btn-models')!
      const panel = root.querySelector<HTMLElement>('#models-panel')!
      const menu = mountModelMenu(panel, opener, async () => undefined, () => {}, () => {}, () => {})
      menu.setState(state)
      opener.click()
      const row = panel.querySelector('[data-vessel-id="actor"]')
      const select = row?.querySelector('select')
      expect(select?.value).toBe('sea.ship')
      expect(row?.querySelector('input[type="file"]')).toBeNull()
      expect(row?.querySelector('.model-filename')?.textContent).toBe('Built-in model')
      select!.value = ''
      select!.dispatchEvent(new Event('change'))
      const snapshot = state.snapshot()
      const reopened = parseArchive(await writeReplayWithModels(readArchive(archive), {
        version: 1, models: snapshot.map(item => item.binding), roles: state.roleSnapshot(),
      }, new Map(snapshot.map(item => [item.binding.file, item.source as Uint8Array]))))
      expect(reopened.roleOverrides.has('actor')).toBe(false)
      expect(reopened.modelFiles.get(reopened.models[0]!.file)).toEqual(modelBytes)
    } finally {
      registry.clear()
      root.remove()
    }
  })

  it('chooses a model for the requested row and resets it to the built-in model', async () => {
    const registry = new CustomModelRegistry()
    const state = new ModelMenuState([vessel], registry)
    expect(state.canSave).toBe(false)
    await state.choose(vessel.id, new File([obj], 'shape.obj'))
    expect(registry.getCustomModel(vessel.id)?.binding.file).toBe('shape.obj')
    expect(state.canSave).toBe(true)
    state.reset(vessel.id)
    expect(registry.getCustomModel(vessel.id)).toBeNull()
    expect(state.canSave).toBe(false)
  })

  it('keeps manual transforms local to the assigned vessel and can reset them', async () => {
    const registry = new CustomModelRegistry()
    const state = new ModelMenuState([vessel], registry)
    await state.choose(vessel.id, new File([obj], 'shape.obj'))
    state.setTransform(vessel.id, { scale: 2, rotation: [0, 90, 0], offset: [1, 2, 3] })
    expect(registry.getCustomModel(vessel.id)?.binding).toMatchObject({ scale: 2, rotation: [0, 90, 0] })
    state.resetTransform(vessel.id)
    expect(registry.getCustomModel(vessel.id)?.binding).toMatchObject({ scale: 1, offset: [0, 0, 0] })
  })

  it('does not install a file that finishes reading after the replay closes', async () => {
    const registry = new CustomModelRegistry()
    const state = new ModelMenuState([vessel], registry)
    const pending = state.choose(vessel.id, new File([obj], 'shape.obj'))
    state.close()
    await pending
    expect(registry.getCustomModel(vessel.id)).toBeNull()
  })
})

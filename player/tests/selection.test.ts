import { describe, expect, it } from 'vitest';
import type { ReplayEvent } from '../src/format/types';
import { bearingRange } from '../src/playback/geo';
import { eventsForSelection, eventVesselId, ReplayEventIndex } from '../src/playback/selection';

function event(overrides: Partial<ReplayEvent>): ReplayEvent {
  return {
    ut: 1,
    type: 'hit',
    vessel: null,
    target: null,
    body: 'Kerbin',
    lat: 0,
    lon: 0,
    alt: 0,
    source: null,
    weapon: null,
    outcome: null,
    range: null,
    aspect: null,
    damage: null,
    data: {},
    ...overrides,
  };
}

describe('eventsForSelection', () => {
  it('returns every event when nothing is selected', () => {
    const all = [event({ vessel: 'red-1' }), event({ vessel: 'blue-1' })];
    expect(eventsForSelection(all, null)).toEqual(all);
  });

  it('matches source and target as well as vessel', () => {
    const hit = event({ vessel: 'red-1', source: 'blue-1', target: 'red-1' });
    expect(eventsForSelection([hit], 'blue-1')).toHaveLength(1);
    expect(eventsForSelection([hit], 'red-1')).toHaveLength(1);
    expect(eventsForSelection([hit], 'other')).toHaveLength(0);
  });

  it('keeps events whose only owner is the vessel', () => {
    const note = event({ type: 'note', vessel: 'blue-1' });
    expect(eventsForSelection([note], 'blue-1')).toEqual([note]);
  });

  it('shows gunfire and weapon release only on the shooter', () => {
    const gunfire = event({ type: 'gunfire', vessel: 'blue-1', target: 'red-1' });
    const release = event({ type: 'weapon_release', vessel: 'blue-1', target: 'red-1' });
    expect(eventsForSelection([gunfire], 'blue-1')).toHaveLength(1);
    expect(eventsForSelection([gunfire], 'red-1')).toHaveLength(0);
    expect(eventsForSelection([release], 'blue-1')).toHaveLength(1);
    expect(eventsForSelection([release], 'red-1')).toHaveLength(0);
  });

  it('shows a miss on the shooter, not on the target', () => {
    const miss = event({ type: 'miss', vessel: 'red-1', source: 'blue-1', target: 'red-1' });
    expect(eventsForSelection([miss], 'blue-1')).toHaveLength(1);
    expect(eventsForSelection([miss], 'red-1')).toHaveLength(0);
  });

  it('returns an empty array for a transient actor with no events', () => {
    expect(eventsForSelection([event({ vessel: 'red-1' })], 'missile-1')).toEqual([]);
  });
});

describe('eventVesselId', () => {
  it('prefers the vessel that owns the event, then its source and target', () => {
    expect(eventVesselId(event({ vessel: 'red-1', source: 'blue-1', target: 'green-1' }))).toBe('red-1');
    expect(eventVesselId(event({ source: 'blue-1', target: 'green-1' }))).toBe('blue-1');
    expect(eventVesselId(event({ target: 'green-1' }))).toBe('green-1');
    expect(eventVesselId(event({}))).toBeNull();
    expect(
      eventVesselId(event({ type: 'miss', vessel: 'red-1', source: 'blue-1', target: 'red-1' })),
    ).toBe('blue-1');
  });
});

describe('combat selections at playback time', () => {
  it.each([null, 'Custom A'])('uses %s before the first recorded team change', previousTeam => {
    const vessel = { id: 'plane', team: 'Final' };
    const index = new ReplayEventIndex([
      event({ type: 'team_change', vessel: 'plane', ut: 5, data: { team: 'Observed', previousTeam } }),
      event({ type: 'team_change', vessel: 'plane', ut: 10, data: { team: 'Final' } }),
    ]);
    expect(index.teamAt(vessel, 4)).toBe(previousTeam);
    expect(index.teamAt(vessel, 5)).toBe('Observed');
    expect(index.teamAt(vessel, 10)).toBe('Final');
  });

  it('keeps a hit as the last combat event after a weapon switch', () => {
    const hit = event({ vessel: 'plane', ut: 2 });
    const change = event({ type: 'weapon_change', vessel: 'plane', ut: 3, weapon: 'M230' });
    const index = new ReplayEventIndex([hit, change]);
    expect(index.lastCombat('plane', 3)).toBe(hit);
    expect(index.forVessel('plane')).toEqual([hit, change]);
  });
  it('uses the recorded initial weapon, switches, and clears at the event UT', () => {
    const vessel = { id: 'plane', loadout: ['M230'] };
    const index = new ReplayEventIndex([
      event({ type: 'weapon_change', vessel: 'plane', ut: 10, weapon: null }),
      event({ type: 'weapon_change', vessel: 'plane', ut: 5, weapon: 'M230', data: { previousWeapon: null } }),
    ]);
    expect(index.weaponAt(vessel, 4)).toBeNull();
    expect(index.weaponAt(vessel, 5)).toBe('M230');
    expect(index.weaponAt(vessel, 10)).toBeNull();
    expect(new ReplayEventIndex([]).weaponAt(vessel, 10)).toBe('M230');
  });

  it('follows custom team changes independently of side', () => {
    const vessel = { id: 'plane', team: 'Custom A', side: 'neutral' as const };
    const index = new ReplayEventIndex([
      event({ type: 'team_change', vessel: 'plane', ut: 5, data: { team: 'Custom B', side: 'neutral' } }),
      event({ type: 'team_change', vessel: 'plane', ut: 10, data: { team: 'Custom C' } }),
    ]);
    expect(index.teamAt(vessel, 4)).toBe('Custom A');
    expect(index.teamAt(vessel, 5)).toBe('Custom B');
    expect(index.teamAt(vessel, 10)).toBe('Custom C');
    expect(index.sideAt(vessel, 10)).toBe('neutral');
  });
});

describe('bearingRange', () => {
  it('computes bearing and range on the equator', () => {
    const result = bearingRange({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }, 600000);
    expect(result.rangeKm).toBeCloseTo(10.47, 1);
    expect(result.bearingDeg).toBeCloseTo(90, 1);
  });

  it('reports north as bearing zero', () => {
    const result = bearingRange({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }, 600000);
    expect(result.rangeKm).toBeCloseTo(10.47, 1);
    expect(result.bearingDeg).toBeCloseTo(0, 3);
  });

  it('normalizes westbound bearings to 180..360', () => {
    const result = bearingRange({ lat: 0, lon: 1 }, { lat: 0, lon: 0 }, 600000);
    expect(result.bearingDeg).toBeCloseTo(270, 3);
  });
});

// Selection is the single source of truth for which object the analysis UI is
// looking at. Events follow the selected object, not the whole mission.

import type { Replay, ReplayEvent, Side, VesselTrack } from '../format/types';
import { sampleVessel, vesselActiveAt, type VesselState } from './track';

export const COMBAT_EVENT_TYPES = new Set([
  'gunfire', 'countermeasure', 'chaff', 'flare', 'weapon_release', 'impact',
  'proximity_detonation', 'hit', 'kill', 'destroyed', 'miss', 'target_lock',
]);

function eventOwners(event: ReplayEvent): Set<string | null> {
  if (event.type === 'gunfire' || event.type === 'weapon_release') return new Set([event.vessel ?? event.source]);
  if (event.type === 'miss') return new Set([event.source ?? event.vessel]);
  return new Set([event.vessel, event.source, event.target]);
}

/** First index for which `skip` is false, in an already ordered list. */
export function eventBound<T>(items: readonly T[], skip: (item: T) => boolean): number {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (skip(items[mid])) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export class ReplayEventIndex {
  private readonly all: readonly ReplayEvent[];
  private readonly owners = new Map<string, ReplayEvent[]>();
  private readonly combat = new Map<string, ReplayEvent[]>();
  private readonly sides = new Map<string, Array<{ ut: number; side: Side }>>();
  private readonly teams = new Map<string, Array<{ ut: number; team: string; previousTeam?: string | null }>>();
  private readonly weapons = new Map<string, ReplayEvent[]>();
  private readonly actorEnds = new Map<string, number>();
  private readonly vesselEnds = new Map<string, number>();

  constructor(events: readonly ReplayEvent[]) {
    this.all = events.every((item, i) => i === 0 || events[i - 1].ut <= item.ut)
      ? events : events.slice().sort((a, b) => a.ut - b.ut);
    const append = <T>(map: Map<string, T[]>, id: string, item: T): void => {
      const group = map.get(id);
      if (group) group.push(item);
      else map.set(id, [item]);
    };
    for (const event of this.all) {
      const combat = COMBAT_EVENT_TYPES.has(event.type);
      for (const id of eventOwners(event)) {
        if (id === null) continue;
        append(this.owners, id, event);
        if (combat) append(this.combat, id, event);
      }
      if (event.type === 'team_change' && event.vessel !== null) {
        const { side, team, previousTeam } = event.data;
        if (side === 'blue' || side === 'red' || side === 'neutral') {
          append(this.sides, event.vessel, { ut: event.ut, side });
        }
        if (typeof team === 'string' && team.trim()) {
          append(this.teams, event.vessel, {
            ut: event.ut, team,
            previousTeam: previousTeam === null || typeof previousTeam === 'string' ? previousTeam : undefined,
          });
        }
      }
      if (event.type === 'weapon_change' && event.vessel !== null) {
        append(this.weapons, event.vessel, event);
      }
      if (event.type === 'kill' || event.type === 'destroyed' || event.type === 'crash') {
        if (event.vessel !== null) this.vesselEnds.set(event.vessel, event.ut);
        if (event.target !== null) this.vesselEnds.set(event.target, event.ut);
      }
      if (event.type === 'impact' || event.type === 'proximity_detonation' || event.type === 'miss') {
        const actor = event.data?.actorId;
        if (typeof actor === 'string') this.actorEnds.set(actor, event.ut);
      }
    }
  }

  forVessel(id: string | null): readonly ReplayEvent[] {
    return id === null ? this.all : this.owners.get(id) ?? [];
  }

  lastCombat(id: string, ut: number): ReplayEvent | undefined {
    const events = this.combat.get(id);
    return events?.[eventBound(events, event => event.ut <= ut + 1e-6) - 1];
  }

  terminalUt(vessel: Pick<VesselTrack, 'id' | 'transient'>): number | null {
    return (vessel.transient ? this.actorEnds : this.vesselEnds).get(vessel.id) ?? null;
  }

  sideAt(vessel: Pick<VesselTrack, 'id' | 'side'>, ut: number): Side {
    const changes = this.sides.get(vessel.id);
    return changes?.[eventBound(changes, change => change.ut <= ut) - 1]?.side ?? vessel.side ?? 'neutral';
  }

  teamAt(vessel: Pick<VesselTrack, 'id' | 'team'>, ut: number): string | null {
    const changes = this.teams.get(vessel.id);
    if (changes) {
      const change = changes[eventBound(changes, item => item.ut <= ut) - 1];
      if (change) return change.team;
      if (changes[0].previousTeam !== undefined) return changes[0].previousTeam;
    }
    return vessel.team ?? null;
  }

  weaponAt(vessel: Pick<VesselTrack, 'id' | 'loadout'>, ut: number): string | null {
    const changes = this.weapons.get(vessel.id);
    if (changes) {
      const change = changes[eventBound(changes, item => item.ut <= ut) - 1];
      if (change) return change.weapon;
      const previous = changes[0].data.previousWeapon;
      if (previous === null || typeof previous === 'string') return previous;
    }
    return vessel.loadout[0] ?? null;
  }
}

/** Lazily sampled once per object/UT, shared by UI and scene. */
export class ReplayFrame {
  private readonly states = new Map<VesselTrack, VesselState | null>();
  private readonly sides = new Map<VesselTrack, Side>();
  private readonly teams = new Map<VesselTrack, string | null>();
  private readonly weapons = new Map<VesselTrack, string | null>();
  private readonly active = new Map<VesselTrack, boolean>();

  constructor(private readonly replay: Replay, readonly events: ReplayEventIndex, readonly ut: number) {}

  sample(vessel: VesselTrack): VesselState | null {
    if (!this.states.has(vessel)) this.states.set(vessel, sampleVessel(vessel, this.ut, this.replay.bodies));
    return this.states.get(vessel) ?? null;
  }

  side(vessel: VesselTrack): Side {
    let side = this.sides.get(vessel);
    if (side === undefined) {
      side = this.events.sideAt(vessel, this.ut);
      this.sides.set(vessel, side);
    }
    return side;
  }

  team(vessel: VesselTrack): string | null {
    if (!this.teams.has(vessel)) this.teams.set(vessel, this.events.teamAt(vessel, this.ut));
    return this.teams.get(vessel) ?? null;
  }

  weapon(vessel: VesselTrack): string | null {
    if (!this.weapons.has(vessel)) this.weapons.set(vessel, this.events.weaponAt(vessel, this.ut));
    return this.weapons.get(vessel) ?? null;
  }

  isActive(vessel: VesselTrack): boolean {
    let active = this.active.get(vessel);
    if (active === undefined) {
      active = vesselActiveAt(vessel, this.ut);
      this.active.set(vessel, active);
    }
    return active;
  }
}

const playback = new WeakMap<Replay, { events: ReplayEventIndex; frame?: ReplayFrame }>();

function cache(replay: Replay) {
  let entry = playback.get(replay);
  if (!entry) {
    entry = { events: new ReplayEventIndex(replay.events) };
    playback.set(replay, entry);
  }
  return entry;
}

export function replayEventIndex(replay: Replay): ReplayEventIndex {
  return cache(replay).events;
}

export function replayFrameAt(replay: Replay, ut: number): ReplayFrame {
  const entry = cache(replay);
  if (entry.frame?.ut !== ut) entry.frame = new ReplayFrame(replay, entry.events, ut);
  return entry.frame;
}

/** Current BDA side at playback time, using team_change events when present. */
export function sideAt(
  vessel: Pick<VesselTrack, 'id' | 'side'>,
  ut: number,
  events: ReplayEvent[],
): Side {
  let side: Side = vessel.side ?? 'neutral';
  for (const event of events) {
    if (event.type !== 'team_change' || event.vessel !== vessel.id || event.ut > ut) continue;
    const next = event.data?.side;
    if (next === 'blue' || next === 'red' || next === 'neutral') side = next;
  }
  return side;
}

export interface Selection {
  primaryId: string | null;
  secondaryId: string | null;
}

/**
 * Events relevant to the selected object. Actor events (gunfire, weapon
 * release) belong to the shooter; a miss belongs to the shooter even though
 * its `vessel` field is the target. Damage events stay visible on both the
 * victim and the shooter.
 */
export function eventsForSelection(events: ReplayEvent[], primaryId: string | null): ReplayEvent[] {
  if (primaryId === null) return events.slice();
  return events.filter((event) => {
    if (event.type === 'gunfire' || event.type === 'weapon_release') {
      return (event.vessel ?? event.source) === primaryId;
    }
    if (event.type === 'miss') {
      return (event.source ?? event.vessel) === primaryId;
    }
    return event.vessel === primaryId || event.source === primaryId || event.target === primaryId;
  });
}

/** Vessel to focus when an event row is activated. */
export function eventVesselId(event: ReplayEvent): string | null {
  // A miss is stored with the target as `vessel`; its actor is the shooter.
  if (event.type === 'miss') return event.source ?? event.vessel ?? null;
  return event.vessel ?? event.source ?? event.target ?? null;
}

/**
 * Weapons keep focus after impact/miss so the camera stays at the last known
 * position instead of jumping back to the launcher. Normal vessels still switch
 * away when they leave the visible window.
 */
export function shouldKeepSelection(
  vessel: { transient: boolean } | null | undefined,
  stillVisible: boolean,
): boolean {
  return stillVisible || vessel != null
}

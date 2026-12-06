import { EV, ev, log } from './events.js';

export const RELICS = Object.freeze([
    {
        id: 'heavyPommel',
        name: 'Heavy Pommel',
        desc: 'Sword hits push enemies back 1 tile. Wall slams deal +1 extra damage.',
        icon: 'pommel',
    },
    {
        id: 'blastRune',
        name: 'Blast Rune',
        desc: 'Fireball explodes in a + shape, dealing 1 splash damage to nearby foes.',
        icon: 'rune',
    },
    {
        id: 'luckyDie',
        name: 'Lucky Die',
        desc: 'Roll with advantage! Rolls the Sword d20 twice and keeps the higher roll.',
        icon: 'die',
    },
    {
        id: 'swiftGreaves',
        name: 'Swift Greaves',
        desc: 'Start every new floor with 1 extra Action Point (4 AP on Turn 1).',
        icon: 'greaves',
    },
    {
        id: 'vampiricEdge',
        name: 'Vampiric Edge',
        desc: 'Heal 1 HP after every 4 enemies you defeat.',
        icon: 'fang',
    },
    {
        id: 'slimeBoots',
        name: 'Slime-Proof Boots',
        desc: 'Walk and stand on green Slime puddles without taking damage.',
        icon: 'slimeBoot',
    },
    {
        id: 'spikedBuckler',
        name: 'Spiked Buckler',
        desc: 'Enemies that hit you in melee (like Gremlins) take 1 damage back.',
        icon: 'buckler',
    },
    {
        id: 'cinderSiphon',
        name: 'Cinder Siphon',
        desc: 'Killing a foe with Fireball or a Fire Pit restores +1 Fireball charge.',
        icon: 'cinder',
    },
    {
        id: 'keenBlade',
        name: 'Keen Blade',
        desc: 'Sword rolls of 17-20 now count as Critical Hits (refunds +1 AP).',
        icon: 'blade',
    },
]);

export function getRelic(id) {
    return RELICS.find((r) => r.id === id) || null;
}

/**
 * Pick up to `count` unowned relics deterministically using `rng`.
 */
export function rollRelicChoices(rng, ownedIds = [], count = 3) {
    const owned = new Set(ownedIds);
    const pool = RELICS.filter((r) => !owned.has(r.id));
    rng.shuffle(pool);
    return pool.slice(0, count);
}

/**
 * Equip a relic on the player and consume a pending relic pick if queued.
 */
export function grantRelic(state, relicId) {
    const relic = getRelic(relicId);
    if (!relic || state.player.hasRelic(relicId)) return [];

    state.player.relics.push(relic.id);
    if (state.pendingRelicPicks > 0) {
        state.pendingRelicPicks -= 1;
    }

    return [
        log(`Equipped ${relic.name}: ${relic.desc}`, relic.icon),
        ev(EV.RELIC_GAINED, { relic }),
    ];
}

/**
 * Advance player level whenever XP crosses `nextLevelXp`.
 * Queues a relic pick when unowned relics remain; otherwise grants a restorative bonus.
 */
export function checkLevelUp(state) {
    const events = [];
    const p = state.player;
    const base = state.balance?.progression?.levelBaseXp ?? 75;
    const step = state.balance?.progression?.levelStepXp ?? 25;
    while (p.xp >= p.nextLevelXp) {
        p.level += 1;
        const nextStep = base + (p.level - 1) * step;
        p.nextLevelXp += nextStep;

        if (p.relics.length + state.pendingRelicPicks < RELICS.length) {
            state.pendingRelicPicks += 1;
        } else {
            const overflow = p.heal(1);
            if (overflow > 0) p.fireballCharges += 1;
        }

        events.push(log(`Level Up! Reached LV ${p.level}!`, 'star'));
        events.push(ev(EV.LEVEL_UP, { level: p.level, x: p.x, y: p.y }));
    }
    return events;
}

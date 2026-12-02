import { EV, ev, log } from './events.js';

export const RELICS = Object.freeze([
    {
        id: 'heavyPommel',
        name: 'Heavy Pommel',
        desc: 'Sword hits knock back 1 tile (+1 wall-slam dmg)',
        icon: 'pommel',
    },
    {
        id: 'blastRune',
        name: 'Blast Rune',
        desc: 'Fireball splashes 1 dmg to orthogonal neighbours',
        icon: 'rune',
    },
    {
        id: 'luckyDie',
        name: 'Lucky Die',
        desc: 'Sword d20 rolls twice with advantage',
        icon: 'die',
    },
    {
        id: 'swiftGreaves',
        name: 'Swift Greaves',
        desc: '+1 AP on Turn 1 of every floor',
        icon: 'greaves',
    },
    {
        id: 'vampiricEdge',
        name: 'Vampiric Edge',
        desc: 'Restore +1 HP every 4 enemy kills',
        icon: 'fang',
    },
    {
        id: 'slimeBoots',
        name: 'Slime-Proof Boots',
        desc: 'Immune to Slime Trail damage',
        icon: 'slimeBoot',
    },
    {
        id: 'spikedBuckler',
        name: 'Spiked Buckler',
        desc: 'Adjacent melee attackers take 1 thorn dmg',
        icon: 'buckler',
    },
    {
        id: 'cinderSiphon',
        name: 'Cinder Siphon',
        desc: 'Fireball or Fire Pit kills grant +1 Fireball',
        icon: 'cinder',
    },
    {
        id: 'keenBlade',
        name: 'Keen Blade',
        desc: 'Sword crits trigger on 17-20 (+1 AP)',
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
    while (p.xp >= p.nextLevelXp) {
        p.level += 1;
        const nextStep = 80 + (p.level - 1) * 20;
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

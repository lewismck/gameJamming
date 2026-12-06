import { log } from './events.js';

export const ROOM_MODIFIERS = Object.freeze([
    {
        id: 'vault',
        name: 'Treasure Vault',
        shortName: 'VAULT',
        icon: 'chest',
        rewardTag: '2 CHESTS',
        riskTag: '+2 SPIKES',
        accent: 'gold',
        template: 'centralVault',
        genOverrides: { chestCount: 2, extraSpikes: 2 },
        enemyDelta: 0,
        enemyWeights: null,
        xpMultiplier: 1,
        onEnter: null,
    },
    {
        id: 'warren',
        name: 'Slime Warren',
        shortName: 'WARREN',
        icon: 'slimeBoot',
        rewardTag: '+1 FIREBALL',
        riskTag: 'SLIME SWARM',
        accent: 'slime',
        template: null,
        genOverrides: null,
        enemyDelta: 1,
        enemyWeights: { slime: 1, spellcaster: 0, gremlin: 0 },
        xpMultiplier: 1,
        onEnter(state) {
            state.player.fireballCharges += 1;
            return [log('You scavenged +1 Fireball Charge in the Slime Warren!', 'fire')];
        },
    },
    {
        id: 'shrine',
        name: 'Cursed Shrine',
        shortName: 'SHRINE',
        icon: 'shrine',
        rewardTag: 'FULL HEAL',
        riskTag: '+2 ENEMIES',
        accent: 'arcane',
        template: 'pillars',
        genOverrides: null,
        enemyDelta: 2,
        enemyWeights: null,
        xpMultiplier: 1,
        onEnter(state) {
            const missing = Math.max(0, state.player.maxHp - state.player.hp);
            state.player.heal(missing);
            return [
                log(
                    missing > 0
                        ? `The Cursed Shrine restores you to full health (+${missing} HP)!`
                        : 'The Cursed Shrine hums, though HP is already full',
                    'shrine',
                ),
            ];
        },
    },
    {
        id: 'foundry',
        name: 'Ember Foundry',
        shortName: 'FOUNDRY',
        icon: 'fire',
        rewardTag: '2X KILL XP',
        riskTag: 'EXTRA LAVA',
        accent: 'fire',
        template: null,
        genOverrides: { extraFirePits: 3 },
        enemyDelta: 0,
        enemyWeights: null,
        xpMultiplier: 2,
        onEnter: null,
    },
    {
        id: 'hearth',
        name: 'Hearth Alcove',
        shortName: 'HEARTH',
        icon: 'heartFull',
        rewardTag: 'HEAL +2 HP',
        riskTag: 'LIGHT PATROL',
        accent: 'slime',
        template: 'chambers',
        genOverrides: null,
        enemyDelta: -1,
        enemyWeights: null,
        xpMultiplier: 1,
        onEnter(state) {
            const overflow = state.player.heal(2);
            const healed = 2 - overflow;
            return [
                log(
                    healed > 0
                        ? `You rested by the warm hearth (+${healed} HP)`
                        : 'The hearth warms you, though HP is already full',
                    'heartFull',
                ),
            ];
        },
    },
    {
        id: 'gallery',
        name: 'Arcane Gallery',
        shortName: 'GALLERY',
        icon: 'rune',
        rewardTag: '+1 MAX HP',
        riskTag: 'CASTERS',
        accent: 'arcane',
        template: 'gauntlet',
        genOverrides: null,
        enemyDelta: 0,
        enemyWeights: { slime: 1, spellcaster: 3, gremlin: 1 },
        xpMultiplier: 1,
        onEnter(state) {
            state.player.maxHp += 1;
            state.player.heal(1);
            return [log('Arcane Gallery empowers your vitality (+1 Max HP)!', 'rune')];
        },
    },
]);

export function getModifier(id) {
    return ROOM_MODIFIERS.find((m) => m.id === id) || null;
}

/**
 * Roll 2 distinct next-floor room options, filtering out healing rooms
 * (Hearth Alcove and Cursed Shrine) when the player is already at full HP.
 */
export function rollDescentChoices(rng, state = null) {
    const atFullHp = state?.player && state.player.hp >= state.player.maxHp;
    const pool = ROOM_MODIFIERS.filter((m) => {
        if ((m.id === 'hearth' || m.id === 'shrine') && atFullHp) return false;
        return true;
    });
    const candidates = pool.length >= 2 ? [...pool] : [...ROOM_MODIFIERS];
    rng.shuffle(candidates);
    return candidates.slice(0, 2);
}

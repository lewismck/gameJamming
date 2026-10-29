import { emit } from '../events.js';

export const MOD_RARITIES = {
    COMMON: 'common',
    RARE: 'rare',
    LEGENDARY: 'legendary',
};

export const RARITY_WEIGHTS = {
    [MOD_RARITIES.COMMON]: 0.70,
    [MOD_RARITIES.RARE]: 0.25,
    [MOD_RARITIES.LEGENDARY]: 0.05,
};

export const RARITY_COLORS = {
    [MOD_RARITIES.COMMON]: '#22F0FF',    // Electric Cyan
    [MOD_RARITIES.RARE]: '#B84DFF',      // Neon Purple
    [MOD_RARITIES.LEGENDARY]: '#FFE45E', // Solar Gold / Rainbow
};

export const MOD_CHIPS = [
    {
        id: 'hull_plating',
        name: 'Hull Plating',
        rarity: MOD_RARITIES.COMMON,
        icon: '🛡️',
        description: '+1 Max HP & instantly restore 1 HP',
        maxStacks: 3,
    },
    {
        id: 'overclock',
        name: 'Overclock',
        rarity: MOD_RARITIES.COMMON,
        icon: '⚡',
        description: '+15% Weapon fire rate',
        maxStacks: 3,
    },
    {
        id: 'piercing_rounds',
        name: 'Piercing Rounds',
        rarity: MOD_RARITIES.COMMON,
        icon: '🎯',
        description: 'Bullets punch through +1 enemy',
        maxStacks: 2,
    },
    {
        id: 'twin_barrel',
        name: 'Twin Barrel',
        rarity: MOD_RARITIES.COMMON,
        icon: '🔱',
        description: 'Fire +1 parallel bullet stream',
        maxStacks: 2,
    },
    {
        id: 'magnet_coil',
        name: 'Magnet Coil',
        rarity: MOD_RARITIES.COMMON,
        icon: '🧲',
        description: '+60% Pickup magnet radius',
        maxStacks: 2,
    },
    {
        id: 'long_battery',
        name: 'Long Battery',
        rarity: MOD_RARITIES.COMMON,
        icon: '🔋',
        description: '+40% Power-up active duration',
        maxStacks: 2,
    },
    {
        id: 'prism_splitter',
        name: 'Prism Splitter',
        rarity: MOD_RARITIES.COMMON,
        icon: '💎',
        description: 'Curtain Shot +2 bullets; faster Omni-Fire',
        maxStacks: 2,
    },
    {
        id: 'wingman',
        name: 'Wingman',
        rarity: MOD_RARITIES.RARE,
        icon: '🛸',
        description: 'Orbiting drone that auto-fires plasma darts',
        maxStacks: 2,
    },
    {
        id: 'graze_battery',
        name: 'Graze Battery',
        rarity: MOD_RARITIES.RARE,
        icon: '✨',
        description: '+50% HECK BOMB charge rate from grazing',
        maxStacks: 2,
    },
    {
        id: 'shield_capacitor',
        name: 'Shield Capacitor',
        rarity: MOD_RARITIES.RARE,
        icon: '🔰',
        description: 'Deploy 4s energy shield at sector start',
        maxStacks: 1,
    },
    {
        id: 'bounty_hunter',
        name: 'Bounty Hunter',
        rarity: MOD_RARITIES.RARE,
        icon: '🪙',
        description: '+25% score gain and +1 Combo Multiplier cap',
        maxStacks: 2,
    },
    {
        id: 'ricochet',
        name: 'Ricochet',
        rarity: MOD_RARITIES.RARE,
        icon: '↩️',
        description: 'Bullets bounce off screen edges once',
        maxStacks: 1,
    },
    {
        id: 'second_wind',
        name: 'Second Wind',
        rarity: MOD_RARITIES.LEGENDARY,
        icon: '💖',
        description: 'Survive one lethal blow at 1 HP with 2s shield',
        maxStacks: 1,
    },
    {
        id: 'glass_cannon',
        name: 'Glass Cannon',
        rarity: MOD_RARITIES.LEGENDARY,
        icon: '💀',
        description: '2x Bullet damage, but -1 Max HP',
        maxStacks: 1,
    },
];

export const modsState = {
    activeMods: {},        // Map of modId -> stackCount
    draftChoices: [],      // Array of current rolled chip definitions
    draftActive: false,
    secondWindAvailable: false,
    draftsSeen: 0,
    legendaryPity: 0,
};

export function resetModsState() {
    modsState.activeMods = {};
    modsState.draftChoices = [];
    modsState.draftActive = false;
    modsState.secondWindAvailable = false;
    modsState.draftsSeen = 0;
    modsState.legendaryPity = 0;
}

export function getActiveModCount(modId) {
    return modsState.activeMods[modId] || 0;
}

export function hasMod(modId) {
    return getActiveModCount(modId) > 0;
}

export function getModDefinition(modId) {
    return MOD_CHIPS.find(m => m.id === modId) || null;
}

export function getActiveModsList() {
    return Object.entries(modsState.activeMods)
        .map(([id, stacks]) => {
            const chip = getModDefinition(id);
            return chip ? { chip, stacks } : null;
        })
        .filter(Boolean);
}

/**
 * Returns available mod chips that have not exceeded maxStacks.
 */
export function getEligibleModPool() {
    return MOD_CHIPS.filter(chip => {
        const currentStacks = getActiveModCount(chip.id);
        return currentStacks < chip.maxStacks;
    });
}

/**
 * Rolls up to `count` unique chips with rarity weighting and legendary pity.
 */
export function rollModDraft(count = 3, rng = Math.random) {
    const eligible = getEligibleModPool();
    if (eligible.length === 0) return [];

    modsState.draftsSeen++;
    modsState.legendaryPity++;

    // Adjust legendary weight based on pity
    const effectiveLegendaryWeight = modsState.legendaryPity >= 4 ? 0.35 : RARITY_WEIGHTS[MOD_RARITIES.LEGENDARY];

    const pickRarity = () => {
        const roll = rng();
        if (roll < effectiveLegendaryWeight) return MOD_RARITIES.LEGENDARY;
        if (roll < effectiveLegendaryWeight + RARITY_WEIGHTS[MOD_RARITIES.RARE]) return MOD_RARITIES.RARE;
        return MOD_RARITIES.COMMON;
    };

    const choices = [];
    const pool = [...eligible];

    while (choices.length < Math.min(count, pool.length)) {
        const targetRarity = pickRarity();
        let matches = pool.filter(c => c.rarity === targetRarity);
        if (matches.length === 0) {
            matches = pool; // Fallback to any remaining chip
        }
        const pickedIndex = Math.floor(rng() * matches.length);
        const pickedChip = matches[pickedIndex];
        choices.push(pickedChip);

        // Remove from candidate pool so each draft card is unique
        const poolIndex = pool.findIndex(c => c.id === pickedChip.id);
        if (poolIndex !== -1) pool.splice(poolIndex, 1);

        if (pickedChip.rarity === MOD_RARITIES.LEGENDARY) {
            modsState.legendaryPity = 0;
        }
    }

    modsState.draftChoices = choices;
    modsState.draftActive = true;
    return choices;
}

/**
 * Applies the selected mod to the player and global state.
 */
export function selectMod(modId, player = null) {
    const chip = getModDefinition(modId);
    if (!chip) return false;

    const currentStacks = getActiveModCount(modId);
    if (currentStacks >= chip.maxStacks) return false;

    modsState.activeMods[modId] = currentStacks + 1;
    modsState.draftActive = false;
    modsState.draftChoices = [];

    // Specific on-acquire effects
    if (modId === 'hull_plating' && player) {
        if (typeof player.increaseMaxHealth === 'function') {
            player.increaseMaxHealth(1);
        } else {
            player.health = Math.min(player.health + 1, (player.maxHealth || 3) + 1);
        }
    } else if (modId === 'glass_cannon' && player) {
        if (typeof player.decreaseMaxHealth === 'function') {
            player.decreaseMaxHealth(1);
        } else {
            player.health = Math.max(1, player.health - 1);
        }
    } else if (modId === 'second_wind') {
        modsState.secondWindAvailable = true;
    }

    emit('mod:selected', { chip, stacks: modsState.activeMods[modId] });
    return true;
}

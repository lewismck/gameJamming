// Every gameplay tunable lives here. Values mirror the original prototype unless noted.
export const BALANCE = {
    grid: { cols: 9, rows: 11 },

    gen: {
        wallChance: 0.2,
        spikeWalls: 2,
        chestChance: 0.5,
        chestContents: ['health', 'fireball'],
        fireRowChance: 0.5,
        firePitsMin: 1,
        firePitsMax: 2,
        placementAttempts: 50,
        maxRerolls: 20, // re-roll layouts with an unreachable exit (bug B4)
    },

    player: {
        hp: 3,
        maxHp: 5, // HP cap (bug B8)
        actions: 3,
        fireballCharges: 1,
    },

    sword: {
        // Real d20 (bug B10). Each [maxRoll, damage] band keeps the original uniform 0-4 odds.
        d20Table: [
            [4, 0],
            [8, 1],
            [12, 2],
            [16, 3],
            [20, 4],
        ],
    },

    fireball: { damage: 2 },

    hazards: {
        slimeTrailTurns: 3,
        slimeDamage: 1,
        spikeDamage: 1,
        fireDamage: 100, // effectively instant death
        enemyCollisionDamage: 1,
    },

    enemies: {
        slime: { name: 'Slime', hp: 3, move: 2, xp: 10 },
        spellcaster: { name: 'Spellcaster', hp: 2, move: 2, xp: 15, beamDamage: 2 },
        gremlin: { name: 'Gremlin', hp: 2, move: 3, xp: 15, meleeDamage: 1 },
    },

    spawn: {
        order: ['slime', 'spellcaster', 'gremlin'],
        maxDensity: 5,
        // count = floor(rand * extra + density) + 1, density = min(dungeonsCleared, maxDensity)
        extra: { slime: 3, spellcaster: 2, gremlin: 2 },
    },

    progression: {
        levelXp: 100,
        fireballOnDescend: 1,
        overflowHealthXp: 5, // health chest at full HP (bug B8)
    },
};

// Every gameplay tunable lives here.
export const BALANCE = {
    grid: { cols: 9, rows: 11 },

    gen: {
        wallChance: 0.2,
        spikeWalls: 2,
        chestChance: 0.85,
        chestContents: ['health', 'fireball'],
        fireRowChance: 0.4,
        firePitsMin: 2,
        firePitsMax: 3,
        placementAttempts: 50,
        maxRerolls: 20, // re-roll layouts with an unreachable exit (bug B4)
    },

    player: {
        hp: 4,
        maxHp: 6,
        actions: 3,
        fireballCharges: 1,
    },

    sword: {
        // Real d20 (bug B10). Rebalanced for tactical reliability: 5% miss, 10% crit.
        d20Table: [
            [1, 0],
            [7, 1],
            [14, 2],
            [18, 3],
            [20, 4],
        ],
        critMinRoll: 19,
    },

    bash: {
        damage: 1,
        wallSlamDamage: 1,
        spikeSlamDamage: 2,
        bumpDamage: 1,
        knockbackDist: 1,
    },

    fireball: { damage: 2 },

    hazards: {
        slimeTrailTurns: 3,
        slimeDamage: 1,
        spikeDamage: 1,
        fireDamage: 100, // effectively instant death for player & standard foes
        bossFireDamage: 3,
        enemyCollisionDamage: 1,
    },

    enemies: {
        slime: { name: 'Slime', hp: 3, move: 2, xp: 15 },
        spellcaster: { name: 'Spellcaster', hp: 2, move: 2, xp: 20, beamDamage: 2 },
        gremlin: { name: 'Gremlin', hp: 2, move: 3, xp: 20, meleeDamage: 1 },
        archLich: { name: 'Arch-Lich', hp: 10, move: 2, xp: 150, beamDamage: 2, isBoss: true },
    },

    boss: {
        floorInterval: 5,
        hpPerLoop: 3,
    },

    spawn: {
        order: ['slime', 'spellcaster', 'gremlin'],
        safeRadius: 3,
        floorCounts: [4, 5, 6, 7],
        maxCount: 10,
    },

    progression: {
        levelXp: 0,
        levelBaseXp: 75,
        levelStepXp: 25,
        fireballOnDescend: 1,
        overflowHealthXp: 5, // health chest at full HP (bug B8)
    },
};

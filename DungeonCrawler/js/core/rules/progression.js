import { BALANCE } from '../../config/balance.js';
import { GameState, PHASE } from '../GameState.js';
import { Player } from '../entities/Player.js';
import { createEnemy } from '../entities/enemies/registry.js';
import { log } from '../events.js';
import { TILE } from '../grid/tiles.js';
import { generateDungeon, generateBossArena } from '../grid/dungeonGenerator.js';
import { getModifier } from '../modifiers.js';
import { checkLevelUp } from '../relics.js';
import { createRng, deriveSeed, randomSeed } from '../rng.js';

export function isBossDepth(dungeonsCleared, balance = BALANCE) {
    const interval = balance.boss?.floorInterval ?? 5;
    return (dungeonsCleared + 1) % interval === 0;
}

function manhattan(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function hasClearCardinalLOS(grid, a, b) {
    if (a.x !== b.x && a.y !== b.y) return false;
    const dx = Math.sign(b.x - a.x);
    const dy = Math.sign(b.y - a.y);
    let cx = a.x + dx;
    let cy = a.y + dy;
    while (grid.inBounds(cx, cy)) {
        if (grid.blocksLOS(cx, cy)) return false;
        if (cx === b.x && cy === b.y) return true;
        cx += dx;
        cy += dy;
    }
    return false;
}

function pickWeightedType(rng, weights) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    if (entries.length === 0) return 'slime';
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let roll = rng.int(total);
    for (const [type, weight] of entries) {
        if (roll < weight) return type;
        roll -= weight;
    }
    return entries[0][0];
}

function buildEnemyRoster(rng, count, balance, modifier = null) {
    const order = balance.spawn.order;
    const weights = modifier?.enemyWeights || null;
    const roster = [];

    if (weights) {
        for (let i = 0; i < count; i++) {
            roster.push(pickWeightedType(rng, weights));
        }
        return roster;
    }

    // Guarantee at least one of each enemy archetype when count allows
    const seedMix = [...order];
    rng.shuffle(seedMix);
    for (const t of seedMix) {
        if (roster.length < count) roster.push(t);
    }
    while (roster.length < count) {
        roster.push(rng.pick(order));
    }
    return roster;
}

export function spawnEnemies(state, rng = state.rng, modifier = null) {
    state.enemies = [];
    const depth = state.dungeonsCleared;
    const counts = state.balance.spawn.floorCounts || [4, 5, 6, 7];
    const maxCount = state.balance.spawn.maxCount ?? 10;
    const baseCount =
        depth < counts.length
            ? counts[depth]
            : Math.min(maxCount, counts[counts.length - 1] + Math.floor((depth - counts.length + 1) / 2));
    const totalCount = Math.max(2, baseCount + (modifier?.enemyDelta ?? 0));
    const safeRadius = state.balance.spawn.safeRadius ?? 3;
    const attemptsLimit = state.balance.gen.placementAttempts ?? 50;

    const roster = buildEnemyRoster(rng, totalCount, state.balance, modifier);
    for (const type of roster) {
        let placed = false;
        for (const strict of [true, false]) {
            if (placed) break;
            for (let attempt = 0; attempt < attemptsLimit; attempt++) {
                const x = rng.int(state.grid.cols);
                const y = rng.int(state.grid.rows);
                const tile = state.grid.get(x, y);
                if (!tile || tile.type !== TILE.FLOOR) continue;
                if (x === state.player.x && y === state.player.y) continue;
                if (state.enemyAt(x, y)) continue;
                if (strict && manhattan({ x, y }, state.start) < safeRadius) continue;
                if (strict && type === 'spellcaster' && hasClearCardinalLOS(state.grid, { x, y }, state.start)) {
                    continue;
                }

                state.enemies.push(createEnemy(state.nextEnemyId++, type, x, y, state.balance));
                placed = true;
                break;
            }
        }
    }
}

export function populateDungeon(state, levelRng, modifier = null) {
    const bossFloor = isBossDepth(state.dungeonsCleared, state.balance);
    const layout = bossFloor
        ? generateBossArena(levelRng, state.balance)
        : generateDungeon(levelRng, state.balance, modifier);
    state.grid = layout.grid;
    state.start = layout.start;
    state.exit = layout.exit;
    state.turnNumber = 0;

    state.player.x = layout.start.x;
    state.player.y = layout.start.y;
    state.player.resetActions();
    if (state.player.hasRelic('swiftGreaves')) {
        state.player.actions += 1;
    }
    state.phase = PHASE.PLAYER;

    if (bossFloor) {
        state.exitLocked = true;
        state.floorModifier = {
            id: 'boss',
            name: 'Arch-Lich Sanctum',
            shortName: 'BOSS',
            xpMultiplier: 1,
        };
        const interval = state.balance.boss?.floorInterval ?? 5;
        const loopIndex = Math.floor(state.dungeonsCleared / interval);
        const bonusHp = loopIndex * (state.balance.boss?.hpPerLoop ?? 3);
        const boss = createEnemy(state.nextEnemyId++, 'archLich', 4, 2, state.balance);
        boss.hp += bonusHp;
        boss.maxHp = boss.hp;
        state.enemies = [boss];
    } else {
        state.exitLocked = false;
        spawnEnemies(state, levelRng, modifier);
    }

    return layout;
}

/**
 * Start a new run. First run and "Descend Again" both start at dungeonsCleared = startDepth (0),
 * fixing the initial-difficulty discrepancy (bug B5).
 */
export function newRun({ seed = randomSeed(), balance = BALANCE, startDepth = 0, god = false } = {}) {
    const rng = createRng(seed);
    const state = new GameState({ seed: rng.seed, balance, rng });
    state.dungeonsCleared = startDepth;
    state.player = new Player({
        x: 0,
        y: 0,
        hp: balance.player.hp,
        maxHp: balance.player.maxHp,
        actions: balance.player.actions,
        fireballCharges: balance.player.fireballCharges,
        xp: 0,
        god,
        nextLevelXp: balance.progression.levelBaseXp ?? 75,
    });

    const levelRng = createRng(deriveSeed(state.seed, state.dungeonsCleared));
    populateDungeon(state, levelRng);
    return state;
}

export function nextDungeon(state, modifierId = null) {
    const nextIsBoss = isBossDepth(state.dungeonsCleared + 1, state.balance);
    const modifier = nextIsBoss || !modifierId ? null : getModifier(modifierId);
    state.floorModifier = modifier;
    state.player.xp += state.balance.progression.levelXp;
    state.dungeonsCleared += 1;
    state.player.fireballCharges += state.balance.progression.fireballOnDescend;

    const levelRng = createRng(deriveSeed(state.seed, state.dungeonsCleared));
    populateDungeon(state, levelRng, modifier);

    if (nextIsBoss) {
        return [log('You enter the Arch-Lich Sanctum! Defeat the boss to unlock the exit!', 'skull'), ...checkLevelUp(state)];
    }

    const modEvents = modifier?.onEnter ? modifier.onEnter(state) : [];
    const header = modifier
        ? `You enter the ${modifier.name}...`
        : 'You descend deeper into the dungeon...';
    return [log(header, modifier?.icon || 'stairs'), ...modEvents, ...checkLevelUp(state)];
}

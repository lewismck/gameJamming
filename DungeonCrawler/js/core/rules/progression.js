import { BALANCE } from '../../config/balance.js';
import { GameState, PHASE } from '../GameState.js';
import { Player } from '../entities/Player.js';
import { createEnemy } from '../entities/enemies/registry.js';
import { log } from '../events.js';
import { TILE } from '../grid/tiles.js';
import { generateDungeon } from '../grid/dungeonGenerator.js';
import { createRng, deriveSeed, randomSeed } from '../rng.js';

export function spawnEnemies(state, rng = state.rng) {
    state.enemies = [];
    const density = Math.min(state.dungeonsCleared, state.balance.spawn.maxDensity);

    for (const type of state.balance.spawn.order) {
        const count = rng.int(state.balance.spawn.extra[type]) + density + 1;
        for (let i = 0; i < count; i++) {
            for (let attempt = 0; attempt < state.balance.gen.placementAttempts; attempt++) {
                const x = rng.int(state.grid.cols);
                const y = rng.int(state.grid.rows);
                const tile = state.grid.get(x, y);
                if (!tile || tile.type !== TILE.FLOOR) continue;
                if (x === state.player.x && y === state.player.y) continue;
                if (state.enemyAt(x, y)) continue;

                state.enemies.push(createEnemy(state.nextEnemyId++, type, x, y, state.balance));
                break;
            }
        }
    }
}

export function populateDungeon(state, levelRng) {
    const layout = generateDungeon(levelRng, state.balance);
    state.grid = layout.grid;
    state.start = layout.start;
    state.exit = layout.exit;

    state.player.x = layout.start.x;
    state.player.y = layout.start.y;
    state.player.resetActions();
    state.phase = PHASE.PLAYER;

    spawnEnemies(state, levelRng);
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
    });

    const levelRng = createRng(deriveSeed(state.seed, state.dungeonsCleared));
    populateDungeon(state, levelRng);
    return state;
}

export function nextDungeon(state) {
    state.player.xp += state.balance.progression.levelXp;
    state.dungeonsCleared += 1;
    state.player.fireballCharges += state.balance.progression.fireballOnDescend;

    const levelRng = createRng(deriveSeed(state.seed, state.dungeonsCleared));
    populateDungeon(state, levelRng);
    return [log('You descend deeper into the dungeon...', 'stairs')];
}

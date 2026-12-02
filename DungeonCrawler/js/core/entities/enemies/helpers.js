import { findPath } from '../../grid/pathfinding.js';

export function buildEnemyRecord(id, type, x, y, balance) {
    const stats = balance.enemies[type];
    if (!stats) {
        throw new Error(`Unknown enemy type: ${type}`);
    }
    return {
        id,
        type,
        name: stats.name,
        x,
        y,
        hp: stats.hp,
        maxHp: stats.hp,
        move: stats.move,
        xp: stats.xp,
        beamDamage: stats.beamDamage ?? 0,
        meleeDamage: stats.meleeDamage ?? 0,
        aim: null,
        isBoss: !!stats.isBoss,
        bossPhase: 0,
        bossTelegraph: null,
    };
}

/**
 * Shared 8-way chase helper for enemies: follows shortest walkable path up to
 * maxSteps, stopping before the player or any other living enemy.
 */
export function stepTowardPlayer(enemy, state, maxSteps) {
    const fullPath = findPath(state.grid, enemy, state.player);
    if (!fullPath || fullPath.length === 0) return [];

    const stepsToTake = Math.min(maxSteps, fullPath.length);
    const taken = [];

    for (let i = 0; i < stepsToTake; i++) {
        const step = fullPath[i];
        if (step.x === state.player.x && step.y === state.player.y) break;
        const occupant = state.enemyAt(step.x, step.y);
        if (occupant && occupant !== enemy) break;

        enemy.x = step.x;
        enemy.y = step.y;
        taken.push({ x: step.x, y: step.y });
    }
    return taken;
}

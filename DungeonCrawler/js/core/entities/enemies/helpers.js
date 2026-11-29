import { findPath } from '../../grid/pathfinding.js';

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

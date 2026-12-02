import { EV, ev, log } from '../events.js';
import { PHASE } from '../GameState.js';
import { TILE } from '../grid/tiles.js';
import { reachable, findPath } from '../grid/pathfinding.js';
import { applyDamage } from './damage.js';
import { openChest } from './chest.js';

/**
 * Valid move destinations: reachable within remaining actions, excluding tiles
 * currently occupied by an enemy (bug B3). Stepping through enemies is allowed
 * at the cost of collision damage per step.
 */
export function getMoveTargets(state) {
    if (state.over || state.phase !== PHASE.PLAYER || !state.player.hasActions()) {
        return [];
    }
    return reachable(state.grid, state.player, state.player.actions).filter(
        (t) => !state.enemyAt(t.x, t.y),
    );
}

/**
 * Preview shortest path and hazard damage for moving to (to.x, to.y).
 * Returns null if the destination is invalid or out of reach.
 */
export function previewMove(state, to) {
    if (state.over || state.phase !== PHASE.PLAYER || !state.player.hasActions()) {
        return null;
    }
    if (!state.grid.isWalkable(to.x, to.y) || state.enemyAt(to.x, to.y)) {
        return null;
    }
    const path = findPath(state.grid, state.player, to);
    if (!path || path.length === 0 || path.length > state.player.actions) {
        return null;
    }

    let damage = 0;
    for (const step of path) {
        if (state.enemyAt(step.x, step.y)) {
            damage += state.balance.hazards.enemyCollisionDamage;
        } else {
            const tile = state.grid.get(step.x, step.y);
            if (tile && tile.slimeTurns > 0) {
                damage += state.balance.hazards.slimeDamage;
            }
        }
    }

    return { to: { x: to.x, y: to.y }, path, cost: path.length, damage };
}

/**
 * Apply a player move along a validated path, one step at a time.
 * Stops early on death or reaching the exit. Chests open only when landing on them.
 */
export function applyMove(state, path) {
    if (state.over || state.phase !== PHASE.PLAYER || !path || path.length === 0) {
        return [];
    }
    if (path.length > state.player.actions) {
        return [];
    }
    const dest = path[path.length - 1];
    if (!state.grid.isWalkable(dest.x, dest.y) || state.enemyAt(dest.x, dest.y)) {
        return [];
    }

    const events = [];

    for (const step of path) {
        if (!state.player.hasActions() || state.over) break;

        const from = { x: state.player.x, y: state.player.y };
        state.player.x = step.x;
        state.player.y = step.y;
        state.player.actions -= 1;
        events.push(ev(EV.PLAYER_MOVED, { from, to: { x: step.x, y: step.y } }));

        const tile = state.grid.get(step.x, step.y);
        const enemyOnTile = state.enemyAt(step.x, step.y);
        if (enemyOnTile) {
            events.push(
                ...applyDamage(
                    state,
                    state.player,
                    state.balance.hazards.enemyCollisionDamage,
                    'collision',
                ),
            );
        } else if (tile && tile.slimeTurns > 0) {
            events.push(
                ...applyDamage(
                    state,
                    state.player,
                    state.balance.hazards.slimeDamage,
                    'slime',
                ),
            );
        }

        if (state.player.dead) {
            state.over = true;
            events.push(log('You died!', 'skull'));
            events.push(
                ev(EV.PLAYER_DIED, {
                    xp: state.player.xp,
                    dungeonsCleared: state.dungeonsCleared,
                }),
            );
            return events;
        }

        if (tile && tile.type === TILE.EXIT) {
            events.push(ev(EV.EXIT_REACHED, { x: step.x, y: step.y }));
            return events;
        }
    }

    // Chest opens only if the player ends their move on it
    events.push(...openChest(state, state.player.x, state.player.y));
    return events;
}

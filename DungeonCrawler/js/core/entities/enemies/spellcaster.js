import { EV, ev, log } from '../../events.js';
import { applyDamage } from '../../rules/damage.js';
import { stepTowardPlayer } from './helpers.js';

/**
 * Trace an arcane beam ray along unit direction (dx, dy) from origin.
 * Stops at walls/spike walls or the first living target (player or enemy).
 */
export function traceBeamRay(origin, dx, dy, state) {
    let cx = origin.x + dx;
    let cy = origin.y + dy;
    let endX = origin.x;
    let endY = origin.y;

    while (state.grid.inBounds(cx, cy)) {
        if (state.grid.blocksLOS(cx, cy)) break;
        endX = cx;
        endY = cy;

        if (cx === state.player.x && cy === state.player.y && !state.player.dead) {
            return { endX: cx, endY: cy, hit: { type: 'player', target: state.player, x: cx, y: cy } };
        }
        const other = state.enemyAt(cx, cy);
        if (other && other !== origin) {
            return { endX: cx, endY: cy, hit: { type: 'enemy', target: other, x: cx, y: cy } };
        }

        cx += dx;
        cy += dy;
    }

    return { endX, endY, hit: null };
}

/**
 * Return cardinal unit direction {dx, dy} toward player if walls don't block LOS.
 * Ignores intervening enemies so Spellcasters still lock onto your lane (friendly fire!).
 */
export function findPlayerCardinalDir(enemy, state) {
    const dx = state.player.x - enemy.x;
    const dy = state.player.y - enemy.y;
    if ((dx !== 0 && dy !== 0) || (dx === 0 && dy === 0)) return null;

    const stepX = Math.sign(dx);
    const stepY = Math.sign(dy);
    let cx = enemy.x + stepX;
    let cy = enemy.y + stepY;

    while (state.grid.inBounds(cx, cy)) {
        if (state.grid.blocksLOS(cx, cy)) return null;
        if (cx === state.player.x && cy === state.player.y) {
            return { dx: stepX, dy: stepY };
        }
        cx += stepX;
        cy += stepY;
    }
    return null;
}

/** Legacy pure LOS check along cardinal axes, returning first target hit. */
export function findBeamTarget(enemy, state) {
    const dir = findPlayerCardinalDir(enemy, state);
    if (!dir) return null;
    return traceBeamRay(enemy, dir.dx, dir.dy, state).hit;
}

export function actSpellcaster(enemy, state) {
    // 1. If already locked onto a line last turn, fire the telegraphed beam now!
    if (enemy.aim) {
        const { dx, dy } = enemy.aim;
        enemy.aim = null;
        const { endX, endY, hit } = traceBeamRay(enemy, dx, dy, state);
        const events = [
            ev(EV.TELEGRAPH_CHANGED, {}),
            log(`${enemy.name} fires an arcane beam!`, 'warning'),
        ];
        if (endX !== enemy.x || endY !== enemy.y) {
            events.push(
                ev(EV.BEAM, {
                    from: { x: enemy.x, y: enemy.y },
                    to: { x: endX, y: endY },
                    sourceId: enemy.id,
                }),
            );
        }
        if (hit) {
            events.push(...applyDamage(state, hit.target, enemy.beamDamage, enemy.type));
        }
        return events;
    }

    // 2. If already aligned before moving, lock aim-line (telegraphs for 1 turn)
    const initialDir = findPlayerCardinalDir(enemy, state);
    if (initialDir) {
        enemy.aim = initialDir;
        return [
            ev(EV.TELEGRAPH_CHANGED, {}),
            log(`${enemy.name} charges an arcane beam!`, 'warning'),
        ];
    }

    // 3. Otherwise advance toward the player, then lock aim if aligned after moving
    const events = [log(`${enemy.name} is moving`)];
    const from = { x: enemy.x, y: enemy.y };
    const path = stepTowardPlayer(enemy, state, enemy.move);
    if (path.length > 0) {
        events.push(ev(EV.ENEMY_MOVED, { id: enemy.id, from, path }));
        const postDir = findPlayerCardinalDir(enemy, state);
        if (postDir) {
            enemy.aim = postDir;
            events.push(ev(EV.TELEGRAPH_CHANGED, {}));
            events.push(log(`${enemy.name} locks onto you!`, 'warning'));
        }
    }

    return events;
}

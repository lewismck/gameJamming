import { EV, ev, log } from '../../events.js';
import { applyDamage } from '../../rules/damage.js';
import { stepTowardPlayer } from './helpers.js';

/**
 * Pure line-of-sight check along cardinal axes. Walls / spike walls block;
 * stops on the player or the first living enemy (friendly fire).
 */
export function findBeamTarget(enemy, state) {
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
            return { type: 'player', target: state.player, x: cx, y: cy };
        }
        const other = state.enemyAt(cx, cy);
        if (other && other !== enemy) {
            return { type: 'enemy', target: other, x: cx, y: cy };
        }

        cx += stepX;
        cy += stepY;
    }
    return null;
}

function fireBeam(enemy, state, hit) {
    return [
        log(`${enemy.name} attacks`),
        ev(EV.BEAM, { from: { x: enemy.x, y: enemy.y }, to: { x: hit.x, y: hit.y }, sourceId: enemy.id }),
        ...applyDamage(state, hit.target, enemy.beamDamage, enemy.type),
    ];
}

export function actSpellcaster(enemy, state) {
    // 1. Prioritise shooting rather than advancing if aligned before moving
    const initialHit = findBeamTarget(enemy, state);
    if (initialHit) {
        return fireBeam(enemy, state, initialHit);
    }

    // 2. Otherwise advance toward the player
    const events = [log(`${enemy.name} is moving`)];
    const from = { x: enemy.x, y: enemy.y };
    const path = stepTowardPlayer(enemy, state, enemy.move);
    if (path.length > 0) {
        events.push(ev(EV.ENEMY_MOVED, { id: enemy.id, from, path }));
        // 3. Re-check LOS after moving
        const postMoveHit = findBeamTarget(enemy, state);
        if (postMoveHit) {
            events.push(...fireBeam(enemy, state, postMoveHit));
        }
    }

    return events;
}

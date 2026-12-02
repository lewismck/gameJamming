import { EV, ev, log } from '../events.js';
import { PHASE } from '../GameState.js';
import { DIRS4, DIRS8 } from '../grid/Grid.js';
import { BALANCE } from '../../config/balance.js';
import { applyDamage } from './damage.js';

/**
 * Sword can target adjacent (8-way) tiles occupied by a living enemy (bug B9).
 */
export function getSwordTargets(state) {
    if (state.over || state.phase !== PHASE.PLAYER || !state.player.hasActions()) {
        return [];
    }
    return state.grid
        .neighbors(state.player.x, state.player.y, DIRS8)
        .filter((n) => !!state.enemyAt(n.x, n.y));
}

/**
 * Fireball fires along cardinal rays, stopped by walls/spike walls or the first enemy.
 */
export function getFireballTargets(state) {
    if (state.over || state.phase !== PHASE.PLAYER || !state.player.hasActions()) {
        return [];
    }
    const out = [];
    for (const [dx, dy] of DIRS4) {
        let cx = state.player.x + dx;
        let cy = state.player.y + dy;
        while (state.grid.inBounds(cx, cy)) {
            if (state.grid.blocksLOS(cx, cy)) break;
            out.push({ x: cx, y: cy });
            if (state.enemyAt(cx, cy)) break;
            cx += dx;
            cy += dy;
        }
    }
    return out;
}

/** Roll a real d20 (1-20) and map to damage with uniform 0-4 odds (bug B10). */
export function rollD20(rng, d20Table = BALANCE.sword.d20Table) {
    const roll = rng.int(20) + 1;
    for (const [maxRoll, damage] of d20Table) {
        if (roll <= maxRoll) return { roll, damage };
    }
    const last = d20Table[d20Table.length - 1];
    return { roll, damage: last ? last[1] : 0 };
}

export function resolveSword(state, target, rng = state.rng) {
    if (state.over || state.phase !== PHASE.PLAYER || !state.player.hasActions()) {
        return [];
    }
    const valid = getSwordTargets(state).some((t) => t.x === target.x && t.y === target.y);
    if (!valid) return [];

    state.player.actions -= 1;
    const { roll, damage } = rollD20(rng, state.balance.sword.d20Table);
    const enemy = state.enemyAt(target.x, target.y);

    const events = [
        ev(EV.SWORD_SWING, {
            from: { x: state.player.x, y: state.player.y },
            to: { x: target.x, y: target.y },
        }),
        ev(EV.ATTACK_ROLL, { roll, damage, x: target.x, y: target.y }),
    ];

    if (damage > 0 && enemy) {
        events.push(...applyDamage(state, enemy, damage, 'sword'));
    } else {
        events.push(log(`You swung (d20: ${roll}) and missed!`, 'sword'));
    }
    return events;
}

export function resolveFireball(state, target) {
    if (state.over || state.phase !== PHASE.PLAYER || !state.player.hasActions()) {
        return [];
    }
    const valid = getFireballTargets(state).some((t) => t.x === target.x && t.y === target.y);
    if (!valid) return [];

    if (state.player.fireballCharges <= 0) {
        return [
            ev(EV.NOTICE, {
                x: state.player.x,
                y: state.player.y,
                text: 'NO CHARGES',
            }),
        ];
    }

    state.player.fireballCharges -= 1;
    state.player.actions -= 1;

    const events = [
        ev(EV.FIREBALL, {
            from: { x: state.player.x, y: state.player.y },
            to: { x: target.x, y: target.y },
        }),
    ];

    const enemy = state.enemyAt(target.x, target.y);
    if (enemy) {
        events.push(...applyDamage(state, enemy, state.balance.fireball.damage, 'fireball'));
    } else {
        events.push(log('You hurled a fireball into empty air', 'fire'));
    }

    return events;
}

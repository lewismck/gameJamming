import { EV, ev, log } from '../events.js';
import { PHASE } from '../GameState.js';
import { DIRS4, DIRS8 } from '../grid/Grid.js';
import { TILE } from '../grid/tiles.js';
import { BALANCE } from '../../config/balance.js';
import { applyDamage } from './damage.js';
import { isFireTileActive } from './environment.js';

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
 * Shield Bash targets 8-way adjacent enemies (1 use per player turn).
 */
export function getBashTargets(state) {
    if (
        state.over ||
        state.phase !== PHASE.PLAYER ||
        !state.player.hasActions() ||
        state.player.bashUsed
    ) {
        return [];
    }
    return getSwordTargets(state);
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

/** Roll a real d20 (1-20) and map to damage using the configured damage table (bug B10). */
export function rollD20(rng, d20Table = BALANCE.sword.d20Table) {
    const roll = rng.int(20) + 1;
    for (const [maxRoll, damage] of d20Table) {
        if (roll <= maxRoll) return { roll, damage };
    }
    const last = d20Table[d20Table.length - 1];
    return { roll, damage: last ? last[1] : 0 };
}

/**
 * Knock an enemy along (dx, dy) up to `dist` tiles, triggering wall/spike slams,
 * enemy collision bumps, aim disruption, and active fire-pit hazards.
 */
export function applyKnockback(state, enemy, dx, dy, dist = 1, { bonusWallSlam = 0 } = {}) {
    const events = [];
    if (!enemy || enemy.hp <= 0 || (dx === 0 && dy === 0)) return events;

    const bashCfg = state.balance.bash ?? BALANCE.bash;
    for (let step = 0; step < dist; step++) {
        if (enemy.hp <= 0) break;
        const nx = enemy.x + dx;
        const ny = enemy.y + dy;

        // 1. Wall, spike wall, or dungeon edge slam
        if (!state.grid.inBounds(nx, ny) || !state.grid.isWalkable(nx, ny)) {
            const hitTile = state.grid.get(nx, ny);
            const isSpikes = hitTile?.type === TILE.SPIKE_WALL;
            const slamDmg = (isSpikes ? bashCfg.spikeSlamDamage : bashCfg.wallSlamDamage) + bonusWallSlam;
            events.push(
                ev(EV.NOTICE, {
                    x: enemy.x,
                    y: enemy.y,
                    text: isSpikes ? 'SPIKE SLAM!' : 'SLAM!',
                }),
            );
            events.push(...applyDamage(state, enemy, slamDmg, isSpikes ? 'spikes' : 'slam'));
            break;
        }

        // 2. Collide with another living enemy
        const other = state.enemyAt(nx, ny);
        if (other && other !== enemy) {
            events.push(ev(EV.NOTICE, { x: nx, y: ny, text: 'BUMP!' }));
            events.push(...applyDamage(state, enemy, bashCfg.bumpDamage, 'slam'));
            events.push(...applyDamage(state, other, bashCfg.bumpDamage, 'slam'));
            break;
        }

        // 3. Slide onto open walkable tile
        const from = { x: enemy.x, y: enemy.y };
        enemy.x = nx;
        enemy.y = ny;
        events.push(ev(EV.ENEMY_KNOCKED, { id: enemy.id, from, to: { x: nx, y: ny } }));

        // Disrupt charged Spellcaster aim
        if (enemy.aim) {
            enemy.aim = null;
            events.push(ev(EV.TELEGRAPH_CHANGED, {}));
            events.push(ev(EV.NOTICE, { x: nx, y: ny, text: 'DISRUPTED!' }));
            events.push(log(`${enemy.name}'s aim was disrupted!`, 'sword'));
        }

        // Immediate hazard resolution when knocked onto an active fire pit
        const landTile = state.grid.get(nx, ny);
        if (isFireTileActive(landTile, state.turnNumber)) {
            events.push(ev(EV.FIRE_FLARE, { tiles: [{ x: nx, y: ny }] }));
            const fireDmg = enemy.isBoss
                ? state.balance.hazards.bossFireDamage
                : state.balance.hazards.fireDamage;
            events.push(...applyDamage(state, enemy, fireDmg, 'fire'));
            if (enemy.isBoss && enemy.hp > 0) {
                enemy.x = from.x;
                enemy.y = from.y;
                events.push(ev(EV.ENEMY_KNOCKED, { id: enemy.id, from: { x: nx, y: ny }, to: from }));
            }
            break;
        }
    }

    return events;
}

export function resolveSword(state, target, rng = state.rng) {
    if (state.over || state.phase !== PHASE.PLAYER || !state.player.hasActions()) {
        return [];
    }
    const valid = getSwordTargets(state).some((t) => t.x === target.x && t.y === target.y);
    if (!valid) return [];

    state.player.actions -= 1;
    let rolled = rollD20(rng, state.balance.sword.d20Table);
    if (state.player.hasRelic('luckyDie')) {
        const second = rollD20(rng, state.balance.sword.d20Table);
        if (second.roll > rolled.roll) rolled = second;
    }
    const { roll, damage } = rolled;
    const critThreshold = state.player.hasRelic('keenBlade')
        ? 17
        : (state.balance.sword.critMinRoll ?? 19);
    const crit = damage > 0 && roll >= critThreshold;
    const enemy = state.enemyAt(target.x, target.y);

    const events = [
        ev(EV.SWORD_SWING, {
            from: { x: state.player.x, y: state.player.y },
            to: { x: target.x, y: target.y },
        }),
        ev(EV.ATTACK_ROLL, { roll, damage, crit, x: target.x, y: target.y }),
    ];

    if (damage > 0 && enemy) {
        events.push(...applyDamage(state, enemy, damage, 'sword'));
        if (state.player.hasRelic('heavyPommel') && enemy.hp > 0) {
            const dx = Math.sign(target.x - state.player.x);
            const dy = Math.sign(target.y - state.player.y);
            events.push(...applyKnockback(state, enemy, dx, dy, 1, { bonusWallSlam: 1 }));
        }
        if (crit) {
            state.player.actions += 1;
            events.push(ev(EV.CRIT, { roll, x: state.player.x, y: state.player.y }));
            events.push(ev(EV.NOTICE, { x: state.player.x, y: state.player.y, text: 'CRIT! +1 AP' }));
            events.push(log(`Critical hit! (d20: ${roll}) +1 AP refunded!`, 'sword'));
        }
    } else {
        events.push(log(`You swung (d20: ${roll}) and missed!`, 'sword'));
    }
    return events;
}

export function resolveBash(state, target) {
    if (
        state.over ||
        state.phase !== PHASE.PLAYER ||
        !state.player.hasActions() ||
        state.player.bashUsed
    ) {
        return [];
    }
    const valid = getBashTargets(state).some((t) => t.x === target.x && t.y === target.y);
    if (!valid) return [];

    const enemy = state.enemyAt(target.x, target.y);
    if (!enemy) return [];

    const bashCfg = state.balance.bash ?? BALANCE.bash;
    const dx = Math.sign(target.x - state.player.x);
    const dy = Math.sign(target.y - state.player.y);

    state.player.actions -= 1;
    state.player.bashUsed = true;

    const events = [
        log(`You shield-bashed ${enemy.name}!`, 'sword'),
        ev(EV.BASH, {
            from: { x: state.player.x, y: state.player.y },
            to: { x: target.x, y: target.y },
        }),
        ...applyDamage(state, enemy, bashCfg.damage, 'bash'),
    ];

    if (enemy.hp > 0) {
        events.push(...applyKnockback(state, enemy, dx, dy, bashCfg.knockbackDist));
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

    if (state.player.hasRelic('blastRune')) {
        for (const n of state.grid.neighbors(target.x, target.y, DIRS4)) {
            const splash = state.enemyAt(n.x, n.y);
            if (splash && splash !== enemy) {
                events.push(...applyDamage(state, splash, 1, 'fireball'));
            }
        }
    }

    return events;
}

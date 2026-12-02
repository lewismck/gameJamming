import { EV, ev, log } from '../../events.js';
import { DIRS8 } from '../../grid/Grid.js';
import { TILE } from '../../grid/tiles.js';
import { applyDamage } from '../../rules/damage.js';
import { isFireTileActive } from '../../rules/environment.js';
import { buildEnemyRecord } from './helpers.js';
import { traceBeamRay } from './spellcaster.js';

const PLUS_RAYS = Object.freeze([
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
]);

const CROSS_RAYS = Object.freeze([
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
]);

function chebyshev(ax, ay, bx, by) {
    return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

function stepBoss(enemy, state, rng) {
    const from = { x: enemy.x, y: enemy.y };
    const path = [];

    for (let step = 0; step < enemy.move; step++) {
        const candidates = state.grid
            .neighbors(enemy.x, enemy.y, DIRS8)
            .filter((n) => {
                const tile = state.grid.get(n.x, n.y);
                if (!tile || !state.grid.isWalkable(n.x, n.y)) return false;
                if (isFireTileActive(tile, state.turnNumber)) return false;
                if (n.x === state.player.x && n.y === state.player.y) return false;
                if (state.enemyAt(n.x, n.y)) return false;
                return true;
            });

        if (candidates.length === 0) break;

        candidates.sort((a, b) => {
            const da = Math.abs(chebyshev(a.x, a.y, state.player.x, state.player.y) - 3);
            const db = Math.abs(chebyshev(b.x, b.y, state.player.x, state.player.y) - 3);
            if (da !== db) return da - db;
            return rng.int(3) - 1;
        });

        const next = candidates[0];
        const currentScore = Math.abs(chebyshev(enemy.x, enemy.y, state.player.x, state.player.y) - 3);
        const nextScore = Math.abs(chebyshev(next.x, next.y, state.player.x, state.player.y) - 3);
        if (step > 0 && nextScore > currentScore) break;

        enemy.x = next.x;
        enemy.y = next.y;
        path.push({ x: next.x, y: next.y });
    }

    if (path.length === 0) return [];
    return [ev(EV.ENEMY_MOVED, { id: enemy.id, from, path })];
}

function summonGremlin(enemy, state, rng) {
    const gremlinCount = state.enemies.filter((e) => e.type === 'gremlin' && e.hp > 0).length;
    if (gremlinCount >= 2) return [];

    const spots = [];
    state.grid.forEach((tile) => {
        if (tile.type !== TILE.FLOOR) return;
        if (isFireTileActive(tile, state.turnNumber)) return;
        if (tile.x === state.player.x && tile.y === state.player.y) return;
        if (state.enemyAt(tile.x, tile.y)) return;
        const d = chebyshev(tile.x, tile.y, enemy.x, enemy.y);
        if (d >= 1 && d <= 3) spots.push(tile);
    });

    if (spots.length === 0) return [];
    const spot = rng.pick(spots);
    const minion = buildEnemyRecord(state.nextEnemyId++, 'gremlin', spot.x, spot.y, state.balance);
    state.enemies.push(minion);
    return [
        log('Arch-Lich summons a Gremlin!', 'skull'),
        ev(EV.ENEMY_SPAWNED, { enemy: { ...minion } }),
    ];
}

function fireBossRays(enemy, state, rays, label) {
    const events = [
        ev(EV.TELEGRAPH_CHANGED, {}),
        log(label, 'warning'),
    ];
    for (const [dx, dy] of rays) {
        const { endX, endY, hit } = traceBeamRay(enemy, dx, dy, state);
        if (endX !== enemy.x || endY !== enemy.y) {
            events.push(
                ev(EV.BEAM, {
                    from: { x: enemy.x, y: enemy.y },
                    to: { x: endX, y: endY },
                    sourceId: enemy.id,
                }),
            );
        }
        if (hit && hit.target && (hit.target.hp === undefined || hit.target.hp > 0)) {
            events.push(...applyDamage(state, hit.target, enemy.beamDamage, enemy.type));
        }
    }
    return events;
}

/**
 * Arch-Lich 4-turn boss cycle:
 * 0: Move + lock cardinal '+' rays
 * 1: Fire '+' beams + summon Gremlin
 * 2: Move + lock diagonal 'x' rays
 * 3: Fire 'x' beams
 */
export function actArchLich(enemy, state, rng = state.rng) {
    const step = enemy.bossPhase % 4;
    let events = [];

    if (step === 0) {
        events.push(...stepBoss(enemy, state, rng));
        enemy.bossTelegraph = { pattern: 'plus', rays: PLUS_RAYS.map((r) => [...r]) };
        events.push(ev(EV.TELEGRAPH_CHANGED, {}));
        events.push(log('Arch-Lich channels a cardinal cross-beam!', 'warning'));
    } else if (step === 1) {
        const rays = enemy.bossTelegraph?.rays ?? PLUS_RAYS;
        enemy.bossTelegraph = null;
        events.push(...fireBossRays(enemy, state, rays, 'Arch-Lich unleashes a cardinal cross-beam!'));
        if (!state.player.dead) {
            events.push(...summonGremlin(enemy, state, rng));
        }
    } else if (step === 2) {
        events.push(...stepBoss(enemy, state, rng));
        enemy.bossTelegraph = { pattern: 'cross', rays: CROSS_RAYS.map((r) => [...r]) };
        events.push(ev(EV.TELEGRAPH_CHANGED, {}));
        events.push(log('Arch-Lich channels a diagonal cross-beam!', 'warning'));
    } else {
        const rays = enemy.bossTelegraph?.rays ?? CROSS_RAYS;
        enemy.bossTelegraph = null;
        events.push(...fireBossRays(enemy, state, rays, 'Arch-Lich unleashes a diagonal cross-beam!'));
    }

    enemy.bossPhase += 1;
    return events;
}

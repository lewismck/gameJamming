import { EV, ev, log } from '../../events.js';
import { stepTowardPlayer } from './helpers.js';

export function actSlime(enemy, state) {
    const events = [log(`${enemy.name} is moving`)];
    const from = { x: enemy.x, y: enemy.y };
    const path = stepTowardPlayer(enemy, state, enemy.move);

    if (path.length > 0) {
        const trailTurns = state.balance.hazards.slimeTrailTurns;
        const trailed = [];
        for (const pos of path) {
            const tile = state.grid.get(pos.x, pos.y);
            if (tile) {
                tile.slimeTurns = trailTurns;
                trailed.push({ x: pos.x, y: pos.y, turns: trailTurns });
            }
        }
        events.push(ev(EV.ENEMY_MOVED, { id: enemy.id, from, path }));
        events.push(ev(EV.SLIME_TRAIL, { tiles: trailed }));
    }

    return events;
}

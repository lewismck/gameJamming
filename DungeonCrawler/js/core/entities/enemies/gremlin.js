import { EV, ev, log } from '../../events.js';
import { applyDamage } from '../../rules/damage.js';
import { stepTowardPlayer } from './helpers.js';

export function isAdjacent8(a, b) {
    const dx = Math.abs(a.x - b.x);
    const dy = Math.abs(a.y - b.y);
    return dx <= 1 && dy <= 1 && (dx !== 0 || dy !== 0);
}

export function actGremlin(enemy, state) {
    if (isAdjacent8(enemy, state.player)) {
        const events = [
            log(`${enemy.name} attacks the player`),
            ev(EV.MELEE, {
                from: { x: enemy.x, y: enemy.y },
                to: { x: state.player.x, y: state.player.y },
                sourceId: enemy.id,
            }),
            ...applyDamage(state, state.player, enemy.meleeDamage, enemy.type),
        ];
        if (state.player.hasRelic('spikedBuckler') && enemy.hp > 0) {
            events.push(ev(EV.NOTICE, { x: enemy.x, y: enemy.y, text: 'THORNS!' }));
            events.push(...applyDamage(state, enemy, 1, 'thorns'));
        }
        return events;
    }

    const events = [log(`${enemy.name} is moving`)];
    const from = { x: enemy.x, y: enemy.y };
    const path = stepTowardPlayer(enemy, state, enemy.move);
    if (path.length > 0) {
        events.push(ev(EV.ENEMY_MOVED, { id: enemy.id, from, path }));
    }
    return events;
}

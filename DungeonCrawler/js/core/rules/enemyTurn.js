import { EV, ev, log } from '../events.js';
import { ENEMY_BEHAVIOURS } from '../entities/enemies/registry.js';

/** Resolve a single enemy's turn (allows per-enemy sequential animation, bug B7). */
export function runEnemy(state, enemy, rng = state.rng) {
    if (!enemy || enemy.hp <= 0 || state.over) return [];
    const act = ENEMY_BEHAVIOURS[enemy.type];
    if (!act) return [];

    const events = act(enemy, state, rng);
    if (state.player.dead && !state.over) {
        state.over = true;
        events.push(log('You died!', 'skull'));
        events.push(
            ev(EV.PLAYER_DIED, {
                xp: state.player.xp,
                dungeonsCleared: state.dungeonsCleared,
            }),
        );
    }
    return events;
}

/** Resolve all living enemies in order (used by headless simulation / tests). */
export function runAllEnemies(state, rng = state.rng) {
    const events = [];
    for (const enemy of [...state.enemies]) {
        if (state.over) break;
        if (enemy.hp <= 0) continue;
        events.push(...runEnemy(state, enemy, rng));
    }
    return events;
}

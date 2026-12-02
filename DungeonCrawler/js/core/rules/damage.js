import { EV, ev, log } from '../events.js';
import { PLAYER_ID } from '../entities/Player.js';

// Damage sources: 'sword' | 'fireball' | 'spikes' | 'fire' | 'slime' | 'collision' | <enemy type>

function sourceName(state, source) {
    return state.balance.enemies[source]?.name ?? null;
}

/** Kill log line, built from who/what did the killing (bug B1). */
export function killMessage(state, source, victimName) {
    switch (source) {
        case 'sword':
        case 'fireball':
        case 'bash':
            return `You killed ${victimName}`;
        case 'slam':
            return `You slammed ${victimName} into oblivion`;
        case 'spikes':
            return `Spikes killed ${victimName}`;
        case 'fire':
            return `Fire pit killed ${victimName}`;
        case 'spellcaster':
            return `Spellcaster's beam killed ${victimName}`;
        default: {
            const n = sourceName(state, source);
            return n ? `${n} killed ${victimName}` : `${victimName} died`;
        }
    }
}

/**
 * Apply damage to the player or an enemy. Emits DAMAGE (+ KILLED) events targeted at
 * the actual victim with the actual amount (bug B2). Enemy kills grant the player XP.
 */
export function applyDamage(state, target, amount, source) {
    const events = [];
    if (!target) return events;

    if (target.id === PLAYER_ID) {
        const p = state.player;
        if (p.dead) return events;
        const dealt = p.damage(amount);
        events.push(
            log(
                source === 'fire' ? 'You are engulfed by flames!' : `You take ${amount} damage`,
                source === 'fire' ? 'fire' : 'warning',
            ),
        );
        events.push(ev(EV.DAMAGE, { targetId: PLAYER_ID, amount, dealt, source, x: p.x, y: p.y }));
        return events;
    }

    const enemy = target;
    if (enemy.hp <= 0) return events;
    enemy.hp -= amount;
    events.push(
        log(
            source === 'fire'
                ? `${enemy.name} is burned`
                : source === 'slam'
                    ? `${enemy.name} slams for ${amount} damage`
                    : `${enemy.name} takes ${amount} damage`,
            source === 'fire' ? 'fire' : 'sword',
        ),
    );
    events.push(ev(EV.DAMAGE, { targetId: enemy.id, amount, dealt: amount, source, x: enemy.x, y: enemy.y }));

    if (enemy.hp <= 0) {
        state.enemies = state.enemies.filter((e) => e !== enemy);
        state.player.xp += enemy.xp;
        events.push(log(killMessage(state, source, enemy.name), 'skull'));
        events.push(
            ev(EV.KILLED, { targetId: enemy.id, name: enemy.name, by: source, x: enemy.x, y: enemy.y, xp: enemy.xp }),
        );
    }
    return events;
}

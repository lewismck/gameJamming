import { EV, ev, log } from '../events.js';
import { PLAYER_ID } from '../entities/Player.js';
import { checkLevelUp } from '../relics.js';

// Damage sources: 'sword' | 'fireball' | 'bash' | 'slam' | 'spikes' | 'fire' | 'slime' | 'collision' | 'thorns' | <enemy type>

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
        case 'thorns':
            return `Spiked Buckler killed ${victimName}`;
        case 'spikes':
            return `Spikes killed ${victimName}`;
        case 'fire':
            return `Fire pit killed ${victimName}`;
        case 'spellcaster':
            return `Spellcaster's beam killed ${victimName}`;
        case 'archLich':
            return `Arch-Lich's beam killed ${victimName}`;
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
        const mult = state.floorModifier?.xpMultiplier ?? 1;
        const xpGain = enemy.xp * mult;
        state.player.xp += xpGain;
        state.player.killCount += 1;
        events.push(log(killMessage(state, source, enemy.name), 'skull'));
        events.push(
            ev(EV.KILLED, { targetId: enemy.id, name: enemy.name, by: source, x: enemy.x, y: enemy.y, xp: xpGain }),
        );

        // Relic: Vampiric Edge restores +1 HP every 4 enemy kills
        if (state.player.hasRelic('vampiricEdge') && state.player.killCount % 4 === 0 && !state.player.dead) {
            const overflow = state.player.heal(1);
            if (overflow === 0) {
                events.push(log('Vampiric Edge restored 1 HP', 'fang'));
                events.push(ev(EV.NOTICE, { x: state.player.x, y: state.player.y, text: '+1 HP' }));
            }
        }

        // Relic: Cinder Siphon refunds +1 Fireball on fireball or fire-pit kills
        if (state.player.hasRelic('cinderSiphon') && (source === 'fireball' || source === 'fire')) {
            state.player.fireballCharges += 1;
            events.push(log('Cinder Siphon ignited +1 Fireball!', 'cinder'));
            events.push(ev(EV.NOTICE, { x: state.player.x, y: state.player.y, text: '+1 FIRE' }));
        }

        if (enemy.isBoss) {
            state.exitLocked = false;
            state.bossesSlain += 1;
            events.push(log('The iron bars shatter! The exit is open!', 'stairs'));
            events.push(ev(EV.EXIT_UNLOCKED, { x: state.exit?.x ?? 4, y: state.exit?.y ?? 0 }));
        }

        events.push(...checkLevelUp(state));
    }
    return events;
}

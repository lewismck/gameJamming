import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { EV } from '../js/core/events.js';
import { Grid } from '../js/core/grid/Grid.js';
import { TILE } from '../js/core/grid/tiles.js';
import { GameState } from '../js/core/GameState.js';
import { Player } from '../js/core/entities/Player.js';
import { createEnemy } from '../js/core/entities/enemies/registry.js';
import { createRng } from '../js/core/rng.js';
import {
    getSwordTargets,
    getBashTargets,
    getFireballTargets,
    rollD20,
    resolveSword,
    resolveBash,
    resolveFireball,
} from '../js/core/rules/combat.js';

function makeCombatState() {
    const state = new GameState({ seed: 1, balance: BALANCE, rng: createRng(1) });
    state.grid = new Grid(7, 7);
    state.player = new Player({ x: 3, y: 3, hp: 3, maxHp: 5, actions: 3, fireballCharges: 2 });
    return state;
}

describe('combat rules', () => {
    it('restricts sword targets to adjacent tiles occupied by an enemy (B9)', () => {
        const state = makeCombatState();
        expect(getSwordTargets(state)).toEqual([]);

        state.enemies.push(createEnemy(1, 'slime', 4, 4, BALANCE)); // diagonal adjacent
        state.enemies.push(createEnemy(2, 'slime', 5, 3, BALANCE)); // 2 tiles away
        const targets = getSwordTargets(state);
        expect(targets).toEqual([{ x: 4, y: 4 }]);
    });

    it('maps d20 rolls to rebalanced damage bands (5% miss, 10% crit)', () => {
        const counts = [0, 0, 0, 0, 0];
        for (let r = 1; r <= 20; r++) {
            const fakeRng = { int: () => r - 1 };
            const { roll, damage } = rollD20(fakeRng);
            expect(roll).toBe(r);
            counts[damage]++;
        }
        expect(counts).toEqual([1, 6, 7, 4, 2]);
    });

    it('spends 1 action on non-crit sword hit and refunds +1 AP on crit (19-20)', () => {
        const state = makeCombatState();
        state.enemies.push(createEnemy(1, 'slime', 3, 2, BALANCE)); // 3 hp
        const nonCritRng = { int: () => 14 }; // roll 15 -> 3 dmg

        const events = resolveSword(state, { x: 3, y: 2 }, nonCritRng);
        expect(state.player.actions).toBe(2);
        expect(state.enemies).toHaveLength(0);
        expect(state.player.xp).toBe(10);
        expect(events.find((e) => e.type === EV.ATTACK_ROLL)).toMatchObject({
            roll: 15,
            damage: 3,
            crit: false,
        });
        expect(events.some((e) => e.type === EV.KILLED)).toBe(true);

        // Crit roll (20 -> index 19) refunds +1 AP back to 2
        state.enemies.push(createEnemy(2, 'gremlin', 3, 2, BALANCE));
        const critRng = { int: () => 19 };
        const critEvents = resolveSword(state, { x: 3, y: 2 }, critRng);
        expect(state.player.actions).toBe(2);
        expect(critEvents.some((e) => e.type === EV.CRIT)).toBe(true);
    });

    it('stops fireball ray at walls/spike walls and at the first enemy', () => {
        const state = makeCombatState();
        state.grid.set(3, 1, TILE.WALL);
        state.enemies.push(createEnemy(1, 'slime', 5, 3, BALANCE));
        state.enemies.push(createEnemy(2, 'slime', 6, 3, BALANCE)); // behind enemy 1

        const targets = getFireballTargets(state);
        // Up: only (3,2) before wall at (3,1)
        expect(targets.some((t) => t.x === 3 && t.y === 2)).toBe(true);
        expect(targets.some((t) => t.x === 3 && t.y === 1)).toBe(false);
        expect(targets.some((t) => t.x === 3 && t.y === 0)).toBe(false);
        // Right: (4,3) and (5,3), stops before (6,3)
        expect(targets.some((t) => t.x === 5 && t.y === 3)).toBe(true);
        expect(targets.some((t) => t.x === 6 && t.y === 3)).toBe(false);
    });

    it('emits NO CHARGES without spending action when fireball charges are 0', () => {
        const state = makeCombatState();
        state.player.fireballCharges = 0;
        const events = resolveFireball(state, { x: 4, y: 3 });
        expect(state.player.actions).toBe(3);
        expect(events).toHaveLength(1);
        expect(events[0].type).toBe(EV.NOTICE);
    });

    it('spends charge + action and deals 2 damage with fireball', () => {
        const state = makeCombatState();
        const caster = createEnemy(1, 'spellcaster', 5, 3, BALANCE); // 2 hp
        state.enemies.push(caster);
        const events = resolveFireball(state, { x: 5, y: 3 });

        expect(state.player.fireballCharges).toBe(1);
        expect(state.player.actions).toBe(2);
        expect(state.enemies).toHaveLength(0);
        expect(events.some((e) => e.type === EV.FIREBALL)).toBe(true);
        expect(events.some((e) => e.type === EV.KILLED && e.by === 'fireball')).toBe(true);
    });

    it('shield bash knocks enemies into walls, spike walls, allies, fire pits and disrupts aim (once/turn)', () => {
        // 1. Open tile knockback + Spellcaster aim disruption + once-per-turn cap
        const s1 = makeCombatState();
        const caster = createEnemy(1, 'spellcaster', 3, 2, BALANCE);
        caster.aim = { dx: 0, dy: 1 };
        s1.enemies.push(caster);

        const ev1 = resolveBash(s1, { x: 3, y: 2 });
        expect(s1.player.actions).toBe(2);
        expect(s1.player.bashUsed).toBe(true);
        expect(getBashTargets(s1)).toEqual([]);
        expect(caster.hp).toBe(1);
        expect(caster.x).toBe(3);
        expect(caster.y).toBe(1);
        expect(caster.aim).toBeNull();
        expect(ev1.some((e) => e.type === EV.BASH)).toBe(true);
        expect(ev1.some((e) => e.type === EV.ENEMY_KNOCKED)).toBe(true);
        expect(ev1.some((e) => e.type === EV.TELEGRAPH_CHANGED)).toBe(true);

        // 2. Slam into wall (1 base + 1 wall = 2 dmg -> kills 2-HP Gremlin)
        const s2 = makeCombatState();
        s2.grid.set(3, 1, TILE.WALL);
        s2.enemies.push(createEnemy(1, 'gremlin', 3, 2, BALANCE));
        const ev2 = resolveBash(s2, { x: 3, y: 2 });
        expect(s2.enemies).toHaveLength(0);
        expect(ev2.some((e) => e.type === EV.KILLED && e.by === 'slam')).toBe(true);

        // 3. Slam into spike wall (1 base + 2 spike slam = 3 dmg -> kills 3-HP Slime)
        const s3 = makeCombatState();
        s3.grid.set(3, 1, TILE.SPIKE_WALL);
        s3.enemies.push(createEnemy(1, 'slime', 3, 2, BALANCE));
        const ev3 = resolveBash(s3, { x: 3, y: 2 });
        expect(s3.enemies).toHaveLength(0);
        expect(ev3.some((e) => e.type === EV.KILLED && e.by === 'spikes')).toBe(true);

        // 4. Shove into active fire pit (instakills)
        const s4 = makeCombatState();
        s4.grid.set(3, 1, TILE.FIRE_PIT);
        s4.enemies.push(createEnemy(1, 'slime', 3, 2, BALANCE));
        const ev4 = resolveBash(s4, { x: 3, y: 2 });
        expect(s4.enemies).toHaveLength(0);
        expect(ev4.some((e) => e.type === EV.KILLED && e.by === 'fire')).toBe(true);

        // 5. Shove into another enemy bumps both for 1 dmg
        const s5 = makeCombatState();
        const front = createEnemy(1, 'slime', 3, 2, BALANCE);
        const back = createEnemy(2, 'slime', 3, 1, BALANCE);
        s5.enemies.push(front, back);
        resolveBash(s5, { x: 3, y: 2 });
        expect(front.hp).toBe(1);
        expect(back.hp).toBe(2);
    });
});

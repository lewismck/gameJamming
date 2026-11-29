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
    getFireballTargets,
    rollD20,
    resolveSword,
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

    it('maps d20 rolls with uniform 0-4 damage bands (B10)', () => {
        const counts = [0, 0, 0, 0, 0];
        for (let r = 1; r <= 20; r++) {
            const fakeRng = { int: () => r - 1 };
            const { roll, damage } = rollD20(fakeRng);
            expect(roll).toBe(r);
            counts[damage]++;
        }
        expect(counts).toEqual([4, 4, 4, 4, 4]);
    });

    it('spends 1 action on sword attack and awards XP on kill', () => {
        const state = makeCombatState();
        state.enemies.push(createEnemy(1, 'gremlin', 3, 2, BALANCE)); // 2 hp, 15 xp
        const highRollRng = { int: () => 19 }; // roll 20 -> 4 dmg

        const events = resolveSword(state, { x: 3, y: 2 }, highRollRng);
        expect(state.player.actions).toBe(2);
        expect(state.enemies).toHaveLength(0);
        expect(state.player.xp).toBe(15);
        expect(events.find((e) => e.type === EV.ATTACK_ROLL)).toMatchObject({ roll: 20, damage: 4 });
        expect(events.some((e) => e.type === EV.KILLED)).toBe(true);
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
});

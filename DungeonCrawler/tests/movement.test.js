import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { EV } from '../js/core/events.js';
import { Grid } from '../js/core/grid/Grid.js';
import { TILE } from '../js/core/grid/tiles.js';
import { GameState } from '../js/core/GameState.js';
import { Player } from '../js/core/entities/Player.js';
import { createEnemy } from '../js/core/entities/enemies/registry.js';
import { createRng } from '../js/core/rng.js';
import { getMoveTargets, previewMove, applyMove } from '../js/core/rules/movement.js';

function makeState({ px = 2, py = 4, hp = 3, actions = 3 } = {}) {
    const state = new GameState({ seed: 1, balance: BALANCE, rng: createRng(1) });
    state.grid = new Grid(5, 5);
    state.player = new Player({ x: px, y: py, hp, maxHp: 5, actions, fireballCharges: 1 });
    return state;
}

describe('movement rules', () => {
    it('forbids ending a move on an enemy tile (B3) while allowing pass-through', () => {
        const state = makeState({ px: 1, py: 2, actions: 2 });
        state.enemies.push(createEnemy(1, 'slime', 2, 2, BALANCE));

        const targets = getMoveTargets(state);
        expect(targets.some((t) => t.x === 2 && t.y === 2)).toBe(false);
        expect(previewMove(state, { x: 2, y: 2 })).toBeNull();

        // Can pass through (2,2) to reach (3,2) for 2 actions + 1 collision damage
        const preview = previewMove(state, { x: 3, y: 2 });
        expect(preview).not.toBeNull();
        expect(preview.cost).toBe(2);
        expect(preview.damage).toBe(1);
    });

    it('applies step-by-step slime trail damage and stops on death', () => {
        const state = makeState({ px: 0, py: 0, hp: 1, actions: 3 });
        state.grid.get(1, 0).slimeTurns = 3;
        const events = applyMove(state, [{ x: 1, y: 0 }, { x: 2, y: 0 }]);

        expect(state.player.x).toBe(1); // stopped on death before (2,0)
        expect(state.player.dead).toBe(true);
        expect(state.over).toBe(true);
        expect(events.some((e) => e.type === EV.PLAYER_DIED)).toBe(true);
    });

    it('auto-opens chest when walking over or landing on it', () => {
        const state = makeState({ px: 0, py: 0, hp: 2, actions: 3 });
        state.grid.set(1, 0, TILE.CHEST);
        state.grid.get(1, 0).chest = 'health';

        // Passing over (1,0) to (2,0) auto-opens the chest smoothly
        const passEvents = applyMove(state, [{ x: 1, y: 0 }, { x: 2, y: 0 }]);
        expect(state.grid.get(1, 0).type).toBe(TILE.FLOOR);
        expect(state.player.hp).toBe(3);
        expect(passEvents.some((e) => e.type === EV.CHEST_OPENED)).toBe(true);
    });

    it('flags fatalFire (active pit only) and spikeDanger in move previews', () => {
        const state = makeState({ px: 0, py: 2, hp: 4, actions: 3 });
        state.grid.set(1, 2, TILE.FIRE_PIT);
        state.grid.get(1, 2).pulsing = true;
        state.grid.set(2, 1, TILE.SPIKE_WALL);

        // Turn 0: pulsing fire pit is dormant (safe!), spike neighbour is flagged
        const safeFirePreview = previewMove(state, { x: 1, y: 2 });
        expect(safeFirePreview.fatalFire).toBe(false);
        const spikePreview = previewMove(state, { x: 2, y: 2 });
        expect(spikePreview.spikeDanger).toBe(true);

        // Turn 1: pulsing fire pit is blazing (fatal!)
        state.turnNumber = 1;
        const hotFirePreview = previewMove(state, { x: 1, y: 2 });
        expect(hotFirePreview.fatalFire).toBe(true);
    });

    it('emits EXIT_REACHED when stepping onto exit', () => {
        const state = makeState({ px: 0, py: 1, actions: 3 });
        state.grid.set(0, 0, TILE.EXIT);
        const events = applyMove(state, [{ x: 0, y: 0 }]);
        expect(events.some((e) => e.type === EV.EXIT_REACHED)).toBe(true);
    });
});

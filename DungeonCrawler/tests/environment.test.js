import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { EV } from '../js/core/events.js';
import { Grid } from '../js/core/grid/Grid.js';
import { TILE } from '../js/core/grid/tiles.js';
import { GameState } from '../js/core/GameState.js';
import { Player } from '../js/core/entities/Player.js';
import { createEnemy } from '../js/core/entities/enemies/registry.js';
import { createRng } from '../js/core/rng.js';
import { runEnvironment } from '../js/core/rules/environment.js';

function makeEnvState() {
    const state = new GameState({ seed: 1, balance: BALANCE, rng: createRng(1) });
    state.grid = new Grid(5, 5);
    state.player = new Player({ x: 0, y: 0, hp: 3, maxHp: 5, actions: 3, fireballCharges: 1 });
    return state;
}

describe('environment rules', () => {
    it('decays slime trails before checking player standing damage', () => {
        const state = makeEnvState();
        state.grid.get(0, 0).slimeTurns = 1; // expires at start of env turn
        runEnvironment(state);
        expect(state.grid.get(0, 0).slimeTurns).toBe(0);
        expect(state.player.hp).toBe(3);

        state.grid.get(0, 0).slimeTurns = 2; // decays to 1 -> still active -> 1 dmg
        runEnvironment(state);
        expect(state.grid.get(0, 0).slimeTurns).toBe(1);
        expect(state.player.hp).toBe(2);
    });

    it('spike walls damage orthogonal neighbours only (player & enemies)', () => {
        const state = makeEnvState();
        state.grid.set(2, 2, TILE.SPIKE_WALL);
        state.player.x = 2;
        state.player.y = 1; // north (orthogonal)
        const diagEnemy = createEnemy(1, 'slime', 3, 3, BALANCE); // diagonal -> safe
        const orthoEnemy = createEnemy(2, 'slime', 3, 2, BALANCE); // east -> hit
        state.enemies.push(diagEnemy, orthoEnemy);

        const events = runEnvironment(state);
        expect(state.player.hp).toBe(2);
        expect(diagEnemy.hp).toBe(3);
        expect(orthoEnemy.hp).toBe(2);
        const spikesEv = events.find((e) => e.type === EV.SPIKES);
        expect(spikesEv).toBeDefined();
        expect(spikesEv.tiles).toEqual([
            { x: 2, y: 1, dx: 0, dy: -1 },
            { x: 2, y: 3, dx: 0, dy: 1 },
            { x: 1, y: 2, dx: -1, dy: 0 },
            { x: 3, y: 2, dx: 1, dy: 0 },
        ]);
    });

    it('fire pits kill player and enemies standing on them', () => {
        const state = makeEnvState();
        state.grid.set(1, 1, TILE.FIRE_PIT);
        state.grid.set(3, 3, TILE.FIRE_PIT);
        state.player.x = 1;
        state.player.y = 1;
        const enemy = createEnemy(1, 'slime', 3, 3, BALANCE);
        state.enemies.push(enemy);

        const events = runEnvironment(state);
        expect(state.player.dead).toBe(true);
        expect(state.over).toBe(true);
        expect(state.enemies).toHaveLength(0);
        expect(state.player.xp).toBe(15); // enemy killed by fire pit awards XP
        expect(events.some((e) => e.type === EV.PLAYER_DIED)).toBe(true);
        expect(events.some((e) => e.type === EV.LOG && e.text.includes('Fire pit killed Slime'))).toBe(true);
    });

    it('pulsing fire pits alternate safe embers (even turns) and deadly flames (odd turns)', () => {
        const state = makeEnvState();
        state.grid.set(1, 1, TILE.FIRE_PIT);
        state.grid.get(1, 1).pulsing = true;
        state.player.x = 1;
        state.player.y = 1;

        // Turn 0: dormant embers -> no flare, no damage
        state.turnNumber = 0;
        const calmEvents = runEnvironment(state);
        expect(state.player.hp).toBe(3);
        expect(calmEvents.some((e) => e.type === EV.FIRE_FLARE)).toBe(false);

        // Turn 1: active eruption -> flare + deadly
        state.turnNumber = 1;
        const hotEvents = runEnvironment(state);
        expect(state.player.dead).toBe(true);
        expect(hotEvents.some((e) => e.type === EV.FIRE_FLARE)).toBe(true);
    });
});

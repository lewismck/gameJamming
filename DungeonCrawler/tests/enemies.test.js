import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { EV } from '../js/core/events.js';
import { Grid } from '../js/core/grid/Grid.js';
import { TILE } from '../js/core/grid/tiles.js';
import { GameState } from '../js/core/GameState.js';
import { Player } from '../js/core/entities/Player.js';
import { createEnemy } from '../js/core/entities/enemies/registry.js';
import { createRng } from '../js/core/rng.js';
import { runEnemy, runAllEnemies } from '../js/core/rules/enemyTurn.js';

function makeState() {
    const state = new GameState({ seed: 1, balance: BALANCE, rng: createRng(1) });
    state.grid = new Grid(7, 7);
    state.player = new Player({ x: 3, y: 6, hp: 5, maxHp: 5, actions: 3, fireballCharges: 1 });
    return state;
}

describe('enemy behaviours', () => {
    it('slime moves up to 2 tiles toward player and leaves 3-turn slime trail', () => {
        const state = makeState();
        const slime = createEnemy(1, 'slime', 3, 0, BALANCE);
        state.enemies.push(slime);

        const events = runEnemy(state, slime);
        expect(slime.y).toBe(2);
        expect(state.grid.get(3, 1).slimeTurns).toBe(3);
        expect(state.grid.get(3, 2).slimeTurns).toBe(3);
        expect(state.grid.get(3, 0).slimeTurns).toBe(0);
        expect(events.some((e) => e.type === EV.SLIME_TRAIL)).toBe(true);
    });

    it('spellcaster telegraphs beam when aligned (blocked by walls) and fires next turn', () => {
        const state = makeState();
        const caster = createEnemy(1, 'spellcaster', 3, 0, BALANCE);
        state.enemies.push(caster);

        // Blocked by wall -> moves instead of locking aim
        state.grid.set(3, 3, TILE.WALL);
        runEnemy(state, caster);
        expect(state.player.hp).toBe(5);
        expect(caster.aim).toBeNull();
        expect(caster.y).toBeGreaterThan(0);

        // Clear wall and align -> locks aim on Turn 1 without damaging yet
        state.grid.set(3, 3, TILE.FLOOR);
        caster.x = 3;
        caster.y = 1;
        const chargeEvents = runEnemy(state, caster);
        expect(caster.y).toBe(1);
        expect(caster.aim).toEqual({ dx: 0, dy: 1 });
        expect(state.player.hp).toBe(5);
        expect(chargeEvents.some((e) => e.type === EV.TELEGRAPH_CHANGED)).toBe(true);
        expect(chargeEvents.some((e) => e.type === EV.BEAM)).toBe(false);

        // Turn 2 -> fires along locked aim line and clears aim
        const fireEvents = runEnemy(state, caster);
        expect(caster.aim).toBeNull();
        expect(state.player.hp).toBe(3);
        expect(fireEvents.some((e) => e.type === EV.BEAM)).toBe(true);
    });

    it('spellcaster moves and then locks telegraph if aligned after moving', () => {
        const state = makeState();
        state.player.x = 5;
        state.player.y = 3;
        // Walls leave only the diagonal step (4,3) into row 3
        state.grid.set(4, 2, TILE.WALL);
        state.grid.set(3, 3, TILE.WALL);
        const caster = createEnemy(1, 'spellcaster', 3, 2, BALANCE);
        state.enemies.push(caster);

        const events = runEnemy(state, caster);
        expect(caster.x).toBe(4);
        expect(caster.y).toBe(3);
        expect(caster.aim).toEqual({ dx: 1, dy: 0 });
        expect(events.some((e) => e.type === EV.ENEMY_MOVED)).toBe(true);
        expect(events.some((e) => e.type === EV.TELEGRAPH_CHANGED)).toBe(true);
        expect(state.player.hp).toBe(5);
    });

    it('logs friendly fire kill cleanly (B1) and tags actual victim (B2)', () => {
        const state = makeState();
        const caster = createEnemy(1, 'spellcaster', 3, 0, BALANCE);
        const gremlin = createEnemy(2, 'gremlin', 3, 3, BALANCE); // 2 hp, in LOS
        state.enemies.push(caster, gremlin);

        // Turn 1: caster locks aim down column 3; gremlin advances to (3,5)
        runAllEnemies(state);
        expect(caster.aim).toEqual({ dx: 0, dy: 1 });
        expect(state.player.hp).toBe(5);

        // Turn 2: caster fires down column 3, hitting Gremlin (friendly fire!)
        const events = runAllEnemies(state);
        expect(state.enemies).toEqual([caster]);
        expect(state.player.hp).toBe(5);
        expect(state.player.xp).toBe(15);

        const killLog = events.find((e) => e.type === EV.LOG && e.text.includes('killed'));
        expect(killLog.text).toBe("Spellcaster's beam killed Gremlin");
        expect(killLog.icon).toBe('skull');
        const dmgEv = events.find((e) => e.type === EV.DAMAGE);
        expect(dmgEv).toMatchObject({ targetId: gremlin.id, amount: 2, x: 3, y: 5 });
    });

    it('gremlin attacks immediately if adjacent, otherwise chases up to 3 steps', () => {
        const state = makeState();
        const g = createEnemy(1, 'gremlin', 4, 5, BALANCE); // diagonal adjacent to (3,6)
        state.enemies.push(g);

        const events = runEnemy(state, g);
        expect(g.x).toBe(4);
        expect(g.y).toBe(5);
        expect(state.player.hp).toBe(4);
        expect(events.some((e) => e.type === EV.MELEE)).toBe(true);

        // Far away -> moves 3 steps
        g.x = 0;
        g.y = 0;
        runEnemy(state, g);
        expect(Math.max(Math.abs(g.x - 0), Math.abs(g.y - 0))).toBe(3);
    });
});

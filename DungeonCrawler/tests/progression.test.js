import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { EV } from '../js/core/events.js';
import { TILE } from '../js/core/grid/tiles.js';
import { newRun, nextDungeon } from '../js/core/rules/progression.js';
import { openChest } from '../js/core/rules/chest.js';

describe('progression and chest rules', () => {
    it('spawns identical initial difficulty regardless of how run was started (B5)', () => {
        const a = newRun({ seed: 777, balance: BALANCE });
        const b = newRun({ seed: 777, balance: BALANCE });
        expect(a.dungeonsCleared).toBe(0);
        expect(a.enemies.length).toBe(b.enemies.length);
        // Depth 0 minimum is 1+1+1 = 3, max is 3+2+2 = 7
        expect(a.enemies.length).toBeGreaterThanOrEqual(3);
        expect(a.enemies.length).toBeLessThanOrEqual(7);
    });

    it('carries over HP and XP without free descent XP, and grants +1 fireball charge', () => {
        const state = newRun({ seed: 100, balance: BALANCE });
        state.player.hp = 2;
        state.player.xp = 40;
        state.player.fireballCharges = 2;

        nextDungeon(state);
        expect(state.dungeonsCleared).toBe(1);
        expect(state.player.hp).toBe(2);
        expect(state.player.xp).toBe(40);
        expect(state.player.fireballCharges).toBe(3);
        expect(state.player.actions).toBe(BALANCE.player.actions);
    });

    it('caps HP at maxHp (5) and grants overflow XP on health chest (B8)', () => {
        const state = newRun({ seed: 100, balance: BALANCE });
        state.player.hp = BALANCE.player.maxHp;
        state.grid.set(2, 2, TILE.CHEST);
        state.grid.get(2, 2).chest = 'health';

        const events = openChest(state, 2, 2);
        expect(state.player.hp).toBe(BALANCE.player.maxHp);
        expect(state.player.xp).toBe(BALANCE.progression.overflowHealthXp);
        expect(events.find((e) => e.type === EV.CHEST_OPENED)).toMatchObject({
            content: 'health',
            overflowXp: BALANCE.progression.overflowHealthXp,
        });
    });
});

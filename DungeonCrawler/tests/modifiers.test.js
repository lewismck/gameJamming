import { describe, it, expect } from 'vitest';
import { BALANCE } from '../js/config/balance.js';
import { TILE } from '../js/core/grid/tiles.js';
import { isExitReachable } from '../js/core/grid/dungeonGenerator.js';
import { createRng } from '../js/core/rng.js';
import { createEnemy } from '../js/core/entities/enemies/registry.js';
import { applyDamage } from '../js/core/rules/damage.js';
import { newRun, nextDungeon } from '../js/core/rules/progression.js';
import { ROOM_MODIFIERS, getModifier, rollDescentChoices } from '../js/core/modifiers.js';

describe('room modifiers & branching descent', () => {
    it('defines 6 distinct modifiers and skips healing rooms when player is at full HP', () => {
        expect(ROOM_MODIFIERS).toHaveLength(6);
        const state = newRun({ seed: 10, balance: BALANCE });
        state.player.hp = state.player.maxHp;

        for (let seed = 1; seed <= 30; seed++) {
            const pair = rollDescentChoices(createRng(seed), state);
            expect(pair).toHaveLength(2);
            expect(pair[0].id).not.toBe(pair[1].id);
            expect(pair.some((m) => m.id === 'hearth' || m.id === 'shrine')).toBe(false);
        }

        // Damaged player can see Hearth Alcove & Cursed Shrine
        state.player.hp = 2;
        const allSeen = new Set();
        for (let seed = 1; seed <= 50; seed++) {
            for (const m of rollDescentChoices(createRng(seed), state)) allSeen.add(m.id);
        }
        expect(allSeen.has('hearth')).toBe(true);
        expect(allSeen.has('shrine')).toBe(true);
    });

    it('applies Vault, Warren, Shrine, Foundry, Hearth, and Gallery modifiers faithfully', () => {
        // Vault: 2 chests + extra spikes
        const sVault = newRun({ seed: 10, balance: BALANCE });
        nextDungeon(sVault, 'vault');
        expect(sVault.floorModifier.id).toBe('vault');
        expect(sVault.grid.tilesOfType(TILE.CHEST)).toHaveLength(2);
        expect(sVault.grid.tilesOfType(TILE.SPIKE_WALL).length).toBe(4);

        // Warren: +1 fireball charge & 100% slimes
        const sWarren = newRun({ seed: 10, balance: BALANCE });
        const baseFb = sWarren.player.fireballCharges;
        nextDungeon(sWarren, 'warren');
        expect(sWarren.player.fireballCharges).toBe(baseFb + 1 + BALANCE.progression.fireballOnDescend);
        expect(sWarren.enemies.every((e) => e.type === 'slime')).toBe(true);

        // Shrine: full heal + 2 extra enemies (level-up remains the sole relic trigger)
        const sShrine = newRun({ seed: 10, balance: BALANCE });
        sShrine.player.hp = 2;
        nextDungeon(sShrine, 'shrine');
        expect(sShrine.player.hp).toBe(sShrine.player.maxHp);
        expect(sShrine.pendingRelicPicks).toBe(0);
        expect(sShrine.enemies).toHaveLength(BALANCE.spawn.floorCounts[1] + 2);

        // Foundry: extra lava + 2x kill XP
        const sFoundry = newRun({ seed: 10, balance: BALANCE });
        nextDungeon(sFoundry, 'foundry');
        expect(sFoundry.grid.tilesOfType(TILE.FIRE_PIT).length).toBeGreaterThanOrEqual(5);
        const target = createEnemy(99, 'slime', 4, 4, BALANCE); // 15 base xp -> 30 with foundry
        const xpBefore = sFoundry.player.xp;
        sFoundry.enemies.push(target);
        applyDamage(sFoundry, target, 10, 'sword');
        expect(sFoundry.player.xp - xpBefore).toBe(30);

        // Hearth: heals +2 HP and light patrol (-1 enemy)
        const sHearth = newRun({ seed: 10, balance: BALANCE });
        sHearth.player.hp = 2;
        nextDungeon(sHearth, 'hearth');
        expect(sHearth.player.hp).toBe(4);
        expect(sHearth.enemies).toHaveLength(BALANCE.spawn.floorCounts[1] - 1);

        // Gallery: +1 Max HP (and +1 heal)
        const sGallery = newRun({ seed: 10, balance: BALANCE });
        const maxBefore = sGallery.player.maxHp;
        sGallery.player.hp = maxBefore;
        nextDungeon(sGallery, 'gallery');
        expect(sGallery.player.maxHp).toBe(maxBefore + 1);
        expect(sGallery.player.hp).toBe(maxBefore + 1);
    });

    it('keeps exit reachable across 120 seeds for every modifier', () => {
        for (const mod of ROOM_MODIFIERS) {
            expect(getModifier(mod.id)).toBe(mod);
            for (let seed = 1; seed <= 20; seed++) {
                const state = newRun({ seed, balance: BALANCE });
                nextDungeon(state, mod.id);
                expect(isExitReachable({ grid: state.grid, start: state.start, exit: state.exit })).toBe(true);
            }
        }
    });
});

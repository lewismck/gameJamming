import { describe, it, expect, beforeEach } from 'vitest';
import {
    MOD_CHIPS, MOD_RARITIES, modsState, resetModsState,
    getActiveModCount, hasMod, getModDefinition, getEligibleModPool,
    rollModDraft, selectMod, getActiveModsList
} from '../js/systems/mods.js';
import { on } from '../js/events.js';

describe('Rogue-lite MOD CHIPS System (Step 7)', () => {
    beforeEach(() => {
        resetModsState();
    });

    it('defines exactly 14 well-formed MOD CHIPS', () => {
        expect(MOD_CHIPS.length).toBe(14);

        const ids = new Set();
        MOD_CHIPS.forEach(chip => {
            expect(chip.id).toBeTruthy();
            expect(typeof chip.id).toBe('string');
            expect(ids.has(chip.id)).toBe(false);
            ids.add(chip.id);

            expect(chip.name).toBeTruthy();
            expect(chip.description).toBeTruthy();
            expect(chip.icon).toBeTruthy();
            expect(Object.values(MOD_RARITIES)).toContain(chip.rarity);
            expect(chip.maxStacks).toBeGreaterThanOrEqual(1);
        });
    });

    it('retrieves chip definitions by ID correctly', () => {
        const twin = getModDefinition('twin_barrel');
        expect(twin).toBeDefined();
        expect(twin.name).toBe('Twin Barrel');
        expect(twin.rarity).toBe(MOD_RARITIES.COMMON);

        const nonExistent = getModDefinition('laser_sword');
        expect(nonExistent).toBeNull();
    });

    it('rolls 3 unique chips for draft', () => {
        const draft = rollModDraft(3);
        expect(draft.length).toBe(3);
        const uniqueIds = new Set(draft.map(c => c.id));
        expect(uniqueIds.size).toBe(3);
        expect(modsState.draftActive).toBe(true);
        expect(modsState.draftChoices).toEqual(draft);
    });

    it('filters out chips that reached maximum stacks from eligible pool', () => {
        const chip = getModDefinition('ricochet'); // maxStacks: 1
        expect(getEligibleModPool().some(c => c.id === 'ricochet')).toBe(true);

        selectMod('ricochet');
        expect(getActiveModCount('ricochet')).toBe(1);
        expect(hasMod('ricochet')).toBe(true);

        // Now ineligible because maxStacks (1) is reached
        expect(getEligibleModPool().some(c => c.id === 'ricochet')).toBe(false);

        // Attempting to select again should fail
        const secondSelect = selectMod('ricochet');
        expect(secondSelect).toBe(false);
        expect(getActiveModCount('ricochet')).toBe(1);
    });

    it('selectMod applies one-time effects to Player (Hull Plating and Glass Cannon)', () => {
        let maxHpIncrements = 0;
        let maxHpDecrements = 0;
        const mockPlayer = {
            health: 3,
            maxHealth: 3,
            increaseMaxHealth: (amt) => {
                mockPlayer.maxHealth += amt;
                mockPlayer.health += amt;
                maxHpIncrements += amt;
            },
            decreaseMaxHealth: (amt) => {
                mockPlayer.maxHealth = Math.max(1, mockPlayer.maxHealth - amt);
                mockPlayer.health = Math.min(mockPlayer.health, mockPlayer.maxHealth);
                maxHpDecrements += amt;
            },
        };

        // Select Hull Plating -> +1 max health
        selectMod('hull_plating', mockPlayer);
        expect(maxHpIncrements).toBe(1);
        expect(mockPlayer.maxHealth).toBe(4);
        expect(mockPlayer.health).toBe(4);

        // Select Glass Cannon -> -1 max health
        selectMod('glass_cannon', mockPlayer);
        expect(maxHpDecrements).toBe(1);
        expect(mockPlayer.maxHealth).toBe(3);
        expect(mockPlayer.health).toBe(3);
    });

    it('arms Second Wind when selected', () => {
        expect(modsState.secondWindAvailable).toBe(false);
        selectMod('second_wind');
        expect(modsState.secondWindAvailable).toBe(true);
    });

    it('emits mod:selected event on selection', () => {
        let eventPayload = null;
        const unsub = on('mod:selected', (data) => {
            eventPayload = data;
        });

        selectMod('overclock');
        expect(eventPayload).not.toBeNull();
        expect(eventPayload.chip.id).toBe('overclock');
        expect(eventPayload.stacks).toBe(1);

        unsub();
    });

    it('returns formatted list of active mods', () => {
        selectMod('overclock');
        selectMod('overclock');
        selectMod('wingman');

        const activeList = getActiveModsList();
        expect(activeList.length).toBe(2);

        const oc = activeList.find(item => item.chip.id === 'overclock');
        expect(oc.stacks).toBe(2);

        const wm = activeList.find(item => item.chip.id === 'wingman');
        expect(wm.stacks).toBe(1);
    });

    it('resets modsState completely on resetModsState', () => {
        selectMod('twin_barrel');
        selectMod('second_wind');
        expect(hasMod('twin_barrel')).toBe(true);
        expect(modsState.secondWindAvailable).toBe(true);

        resetModsState();
        expect(hasMod('twin_barrel')).toBe(false);
        expect(getActiveModCount('twin_barrel')).toBe(0);
        expect(modsState.secondWindAvailable).toBe(false);
        expect(modsState.draftActive).toBe(false);
        expect(modsState.draftChoices.length).toBe(0);
    });

    it('elevates legendary chance when pity counter reaches threshold', () => {
        modsState.legendaryPity = 4;
        let legendaryCount = 0;
        // Deterministic PRNG mock that rolls 0.30 (would be common normally, but legendary with pity >= 4 where threshold is 0.35)
        const mockRng = () => 0.30;
        const draft = rollModDraft(1, mockRng);
        if (draft.length > 0 && draft[0].rarity === MOD_RARITIES.LEGENDARY) {
            legendaryCount++;
        }
        expect(legendaryCount).toBe(1);
        expect(modsState.legendaryPity).toBe(0); // Resets pity
    });
});

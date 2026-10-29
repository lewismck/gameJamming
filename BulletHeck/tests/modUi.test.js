/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach } from 'vitest';
import { installGameDom } from './helpers/setupDom.js';
import { openModDraftModal, closeModDraftModal, initModDraftDom } from '../js/ui/modDraft.js';
import { modsState, resetModsState, getActiveModCount } from '../js/systems/mods.js';

describe('MOD CHIP Draft UI (Step 7)', () => {
    beforeEach(() => {
        installGameDom();
        resetModsState();
        closeModDraftModal();
        initModDraftDom();
    });

    it('renders the 3-card RAM chip draft overlay with authentic package elements', () => {
        const overlay = document.getElementById('modDraftOverlay');
        expect(overlay).not.toBeNull();
        expect(overlay.style.display).toBe('none');

        openModDraftModal(null, null);

        expect(overlay.style.display).toBe('flex');
        expect(overlay.textContent).toContain('SYS-RAM EXPANSION');

        const chips = overlay.querySelectorAll('.ram-chip');
        expect(chips.length).toBe(3);

        // Verify authentic RAM chip anatomy on every card
        chips.forEach(chip => {
            expect(chip.querySelector('.ram-chip-notch')).not.toBeNull();
            expect(chip.querySelector('.ram-chip-pins.pins-top')).not.toBeNull();
            expect(chip.querySelector('.ram-chip-pins.pins-bottom')).not.toBeNull();
            expect(chip.querySelector('.ram-chip-silkscreen')).not.toBeNull();
            expect(chip.querySelector('.ram-chip-led')).not.toBeNull();
            expect(chip.querySelector('.ram-chip-name')).not.toBeNull();
            expect(chip.querySelector('.ram-chip-desc')).not.toBeNull();
        });
    });

    it('selects a mod on click/tap, hides overlay and triggers onComplete', () => {
        const overlay = document.getElementById('modDraftOverlay');
        let selectedId = null;

        openModDraftModal(null, (id) => {
            selectedId = id;
        });

        const firstChipBtn = overlay.querySelector('.ram-chip');
        const expectedModId = firstChipBtn.getAttribute('data-mod-id');
        expect(expectedModId).toBeTruthy();

        firstChipBtn.click();

        expect(selectedId).toBe(expectedModId);
        expect(getActiveModCount(expectedModId)).toBe(1);
        expect(overlay.style.display).toBe('none');
        expect(modsState.draftActive).toBe(false);
    });

    it('selects corresponding mod on keydown 1, 2, or 3', () => {
        const overlay = document.getElementById('modDraftOverlay');
        let selectedId = null;

        openModDraftModal(null, (id) => {
            selectedId = id;
        });

        const chips = overlay.querySelectorAll('.ram-chip');
        const secondChipId = chips[1].getAttribute('data-mod-id');

        // Simulate pressing key '2'
        window.dispatchEvent(new KeyboardEvent('keydown', { key: '2' }));

        expect(selectedId).toBe(secondChipId);
        expect(getActiveModCount(secondChipId)).toBe(1);
        expect(overlay.style.display).toBe('none');
    });

    it('cleans up listeners and closes modal cleanly', () => {
        const overlay = document.getElementById('modDraftOverlay');
        openModDraftModal(null, null);
        expect(overlay.style.display).toBe('flex');

        closeModDraftModal();
        expect(overlay.style.display).toBe('none');
        expect(modsState.draftActive).toBe(false);
    });
});

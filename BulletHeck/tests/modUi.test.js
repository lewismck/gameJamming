/** @vitest-environment jsdom */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { installGameDom } from './helpers/setupDom.js';
import {
    openModDraftModal,
    closeModDraftModal,
    initModDraftDom,
    MOD_DRAFT_ENTRY_GUARD_MS,
    MOD_DRAFT_SELECT_HOLD_MS,
    MOD_DRAFT_EXIT_FADE_MS,
} from '../js/ui/modDraft.js';
import { modsState, resetModsState, getActiveModCount } from '../js/systems/mods.js';

describe('MOD CHIP Draft UI (Step 7)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        installGameDom();
        resetModsState();
        closeModDraftModal();
        initModDraftDom();
    });

    afterEach(() => {
        closeModDraftModal();
        vi.useRealTimers();
    });

    it('renders the 3-card RAM chip draft overlay in entering state and arms at MOD_DRAFT_ENTRY_GUARD_MS', () => {
        const overlay = document.getElementById('modDraftOverlay');
        expect(overlay).not.toBeNull();
        expect(overlay.style.display).toBe('none');

        openModDraftModal(null, null);

        expect(overlay.style.display).toBe('flex');
        expect(overlay.dataset.state).toBe('entering');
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

        // Advance just shy of the arming guard -> still entering
        vi.advanceTimersByTime(MOD_DRAFT_ENTRY_GUARD_MS - 1);
        expect(overlay.dataset.state).toBe('entering');

        // Reach arming threshold -> transitions to open
        vi.advanceTimersByTime(1);
        expect(overlay.dataset.state).toBe('open');
    });

    it('blocks accidental clicks and keypresses while fading in before arming', () => {
        const overlay = document.getElementById('modDraftOverlay');
        let selectedId = null;

        openModDraftModal(null, (id) => {
            selectedId = id;
        });

        const chips = overlay.querySelectorAll('.ram-chip');
        const firstId = chips[0].getAttribute('data-mod-id');
        const secondId = chips[1].getAttribute('data-mod-id');

        // Stray click & keypress mid-fade-in (e.g. 100ms in) must be ignored
        vi.advanceTimersByTime(100);
        chips[0].click();
        window.dispatchEvent(new KeyboardEvent('keydown', { key: '2' }));

        expect(overlay.dataset.state).toBe('entering');
        expect(overlay.style.display).toBe('flex');
        expect(selectedId).toBeNull();
        expect(getActiveModCount(firstId)).toBe(0);
        expect(getActiveModCount(secondId)).toBe(0);
        expect(modsState.draftActive).toBe(true);

        // Once fade-in guard finishes, intentional click works normally
        vi.advanceTimersByTime(MOD_DRAFT_ENTRY_GUARD_MS - 100);
        expect(overlay.dataset.state).toBe('open');

        chips[0].click();
        expect(overlay.dataset.state).toBe('selected');
        vi.advanceTimersByTime(MOD_DRAFT_SELECT_HOLD_MS + MOD_DRAFT_EXIT_FADE_MS);

        expect(selectedId).toBe(firstId);
        expect(getActiveModCount(firstId)).toBe(1);
        expect(overlay.style.display).toBe('none');
    });

    it('selects a mod on click/tap with 80ms highlight hold, 150ms fade-out, and double-tap guard', () => {
        const overlay = document.getElementById('modDraftOverlay');
        let selectedId = null;
        let completeCalls = 0;

        openModDraftModal(null, (id) => {
            selectedId = id;
            completeCalls++;
        });

        // Arm the modal
        vi.advanceTimersByTime(MOD_DRAFT_ENTRY_GUARD_MS);
        expect(overlay.dataset.state).toBe('open');

        const chips = overlay.querySelectorAll('.ram-chip');
        const firstChipBtn = chips[0];
        const secondChipBtn = chips[1];
        const expectedModId = firstChipBtn.getAttribute('data-mod-id');
        const secondModId = secondChipBtn.getAttribute('data-mod-id');

        firstChipBtn.click();

        // Phase 1: 80ms highlight hold ('selected')
        expect(overlay.dataset.state).toBe('selected');
        expect(firstChipBtn.classList.contains('is-selected')).toBe(true);
        expect(overlay.style.display).toBe('flex');
        expect(modsState.draftActive).toBe(true);

        // Rapid double-tap on another card or keypress during hold must be ignored
        secondChipBtn.click();
        window.dispatchEvent(new KeyboardEvent('keydown', { key: '3' }));

        // Advance through 80ms hold -> enters 150ms fade-out ('closing')
        vi.advanceTimersByTime(MOD_DRAFT_SELECT_HOLD_MS);
        expect(overlay.dataset.state).toBe('closing');
        expect(overlay.style.display).toBe('flex');
        expect(modsState.draftActive).toBe(true);

        // Stray tap during fade-out must also be ignored
        secondChipBtn.click();

        // Advance through 150ms fade-out -> commits mod, hides overlay, fires onComplete once
        vi.advanceTimersByTime(MOD_DRAFT_EXIT_FADE_MS);
        expect(selectedId).toBe(expectedModId);
        expect(completeCalls).toBe(1);
        expect(getActiveModCount(expectedModId)).toBe(1);
        expect(getActiveModCount(secondModId)).toBe(0);
        expect(overlay.style.display).toBe('none');
        expect(overlay.dataset.state).toBeUndefined();
        expect(modsState.draftActive).toBe(false);
    });

    it('selects corresponding mod on keydown 1, 2, or 3 with highlight hold and fade-out', () => {
        const overlay = document.getElementById('modDraftOverlay');
        let selectedId = null;

        openModDraftModal(null, (id) => {
            selectedId = id;
        });

        vi.advanceTimersByTime(MOD_DRAFT_ENTRY_GUARD_MS);

        const chips = overlay.querySelectorAll('.ram-chip');
        const secondChipId = chips[1].getAttribute('data-mod-id');

        // Simulate pressing key '2'
        window.dispatchEvent(new KeyboardEvent('keydown', { key: '2' }));
        expect(overlay.dataset.state).toBe('selected');
        expect(chips[1].classList.contains('is-selected')).toBe(true);

        vi.advanceTimersByTime(MOD_DRAFT_SELECT_HOLD_MS);
        expect(overlay.dataset.state).toBe('closing');

        vi.advanceTimersByTime(MOD_DRAFT_EXIT_FADE_MS);
        expect(selectedId).toBe(secondChipId);
        expect(getActiveModCount(secondChipId)).toBe(1);
        expect(overlay.style.display).toBe('none');
    });

    it('cancels pending entry/hold/exit timers cleanly when closeModDraftModal is called mid-transition', () => {
        const overlay = document.getElementById('modDraftOverlay');
        let selectedId = null;

        openModDraftModal(null, (id) => {
            selectedId = id;
        });

        vi.advanceTimersByTime(MOD_DRAFT_ENTRY_GUARD_MS);
        const firstChip = overlay.querySelector('.ram-chip');
        const firstId = firstChip.getAttribute('data-mod-id');
        firstChip.click();
        expect(overlay.dataset.state).toBe('selected');

        // Abort mid-transition (e.g. player restarted or returned to title)
        closeModDraftModal();
        expect(overlay.style.display).toBe('none');
        expect(overlay.dataset.state).toBeUndefined();
        expect(modsState.draftActive).toBe(false);

        // Advancing timers past hold + fade must not apply mod or invoke stale callback
        vi.advanceTimersByTime(MOD_DRAFT_SELECT_HOLD_MS + MOD_DRAFT_EXIT_FADE_MS + 500);
        expect(selectedId).toBeNull();
        expect(getActiveModCount(firstId)).toBe(0);
    });

    it('keeps mods.css transition states, pointer-event guards, and reduced-motion rules in sync', async () => {
        const fs = await import('fs');
        const path = await import('path');
        const cssPath = path.resolve(__dirname, '../css/mods.css');
        const css = fs.readFileSync(cssPath, 'utf8');

        expect(css).toContain('#modDraftOverlay[data-state="entering-init"]');
        expect(css).toContain('#modDraftOverlay[data-state="entering"] .ram-chip');
        expect(css).toContain('#modDraftOverlay[data-state="open"] .ram-chip');
        expect(css).toContain('#modDraftOverlay[data-state="selected"] .ram-chip.is-selected');
        expect(css).toContain('#modDraftOverlay[data-state="closing"]');
        expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    });
});

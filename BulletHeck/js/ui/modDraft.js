import { rollModDraft, selectMod, modsState } from '../systems/mods.js';
import { emit } from '../events.js';

export const MOD_DRAFT_ENTRY_GUARD_MS = 280;
export const MOD_DRAFT_SELECT_HOLD_MS = 80;
export const MOD_DRAFT_EXIT_FADE_MS = 150;

let draftOverlayEl = null;
let boundKeyHandler = null;
let draftPhase = 'idle'; // 'idle' | 'entering' | 'open' | 'selected' | 'closing'
let entryTimerId = null;
let holdTimerId = null;
let exitTimerId = null;

function clearDraftTimers() {
    if (entryTimerId !== null) {
        clearTimeout(entryTimerId);
        entryTimerId = null;
    }
    if (holdTimerId !== null) {
        clearTimeout(holdTimerId);
        holdTimerId = null;
    }
    if (exitTimerId !== null) {
        clearTimeout(exitTimerId);
        exitTimerId = null;
    }
}

function cleanupKeyListener() {
    if (boundKeyHandler && typeof window !== 'undefined') {
        window.removeEventListener('keydown', boundKeyHandler);
        boundKeyHandler = null;
    }
}

export function initModDraftDom() {
    if (typeof document !== 'undefined') {
        draftOverlayEl = document.getElementById('modDraftOverlay');
    }
}

export function closeModDraftModal() {
    clearDraftTimers();
    cleanupKeyListener();
    draftPhase = 'idle';
    if (draftOverlayEl) {
        draftOverlayEl.style.display = 'none';
        delete draftOverlayEl.dataset.state;
        draftOverlayEl.innerHTML = '';
    }
    modsState.draftActive = false;
}

export function openModDraftModal(player = null, onComplete = null, rng = Math.random) {
    clearDraftTimers();
    cleanupKeyListener();

    if (!draftOverlayEl) initModDraftDom();
    if (!draftOverlayEl) {
        draftPhase = 'idle';
        if (onComplete) onComplete(null);
        return;
    }

    const choices = rollModDraft(3, rng);
    if (!choices || choices.length === 0) {
        draftPhase = 'idle';
        if (onComplete) onComplete(null);
        return;
    }

    // Build RAM Chips HTML
    let cardsHtml = '';
    choices.forEach((chip, index) => {
        const keyNumber = index + 1;
        const shortCode = chip.id.toUpperCase().replace(/_/g, '-').slice(0, 9);
        cardsHtml += `
            <button class="ram-chip rarity-${chip.rarity}" data-mod-id="${chip.id}" data-key="${keyNumber}" role="button" aria-label="Install ${chip.name} RAM Module">
                <!-- Half-moon IC index notch -->
                <div class="ram-chip-notch" aria-hidden="true"></div>

                <!-- Top gold pin contacts -->
                <div class="ram-chip-pins pins-edge pins-top" aria-hidden="true"></div>

                <!-- Silkscreen engineering legend -->
                <div class="ram-chip-silkscreen">
                    <span class="ram-chip-part-no">HECK-IC // ${shortCode}</span>
                    <span class="ram-chip-socket-tag">BANK [0${keyNumber}]</span>
                </div>

                <!-- Main silicon die & specs -->
                <div class="ram-chip-body">
                    <div class="ram-chip-icon-box">
                        <span class="ram-chip-icon">${chip.icon}</span>
                        <span class="ram-chip-led" aria-hidden="true"></span>
                    </div>
                    <div class="ram-chip-content">
                        <div class="ram-chip-title-row">
                            <span class="ram-chip-name">${chip.name}</span>
                            <span class="ram-chip-rarity-badge">${chip.rarity}</span>
                        </div>
                        <div class="ram-chip-desc">${chip.description}</div>
                    </div>
                    <div class="ram-chip-key-badge">[KEY ${keyNumber}]</div>
                </div>

                <!-- Bottom gold connector fingers -->
                <div class="ram-chip-pins pins-edge pins-bottom" aria-hidden="true"></div>
            </button>
        `;
    });

    draftOverlayEl.innerHTML = `
        <div class="mod-draft-header">
            <h2 class="mod-draft-title">SYS-RAM EXPANSION</h2>
            <div class="mod-draft-subtitle">SOCKET 1 MEMORY MODULE INTO FLIGHT COMPUTER</div>
        </div>
        <div class="mod-cards-container">
            ${cardsHtml}
        </div>
    `;

    draftPhase = 'entering';
    draftOverlayEl.dataset.state = 'entering-init';
    draftOverlayEl.style.display = 'flex';
    // Force a single synchronous reflow while simulation is paused so opacity/translate transitions reliably engage
    void draftOverlayEl.offsetWidth;
    draftOverlayEl.dataset.state = 'entering';

    emit('mod:draft_opened', { choices, player });

    entryTimerId = setTimeout(() => {
        entryTimerId = null;
        if (draftPhase !== 'entering' || !modsState.draftActive) return;
        draftPhase = 'open';
        if (draftOverlayEl) {
            draftOverlayEl.dataset.state = 'open';
        }
    }, MOD_DRAFT_ENTRY_GUARD_MS);

    const buttons = draftOverlayEl.querySelectorAll('.ram-chip');

    const handlePick = (modId, pickedBtn = null) => {
        if (draftPhase !== 'open' || !modsState.draftActive) return;
        draftPhase = 'selected';
        cleanupKeyListener();

        const targetBtn = pickedBtn || (draftOverlayEl ? draftOverlayEl.querySelector(`.ram-chip[data-mod-id="${modId}"]`) : null);
        if (targetBtn) {
            targetBtn.classList.add('is-selected');
        }
        if (draftOverlayEl) {
            draftOverlayEl.dataset.state = 'selected';
        }
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try { navigator.vibrate(50); } catch (_) {}
        }

        holdTimerId = setTimeout(() => {
            holdTimerId = null;
            if (draftPhase !== 'selected') return;
            draftPhase = 'closing';
            if (draftOverlayEl) {
                draftOverlayEl.dataset.state = 'closing';
            }

            exitTimerId = setTimeout(() => {
                exitTimerId = null;
                if (draftPhase !== 'closing') return;
                draftPhase = 'idle';
                selectMod(modId, player);
                if (draftOverlayEl) {
                    draftOverlayEl.style.display = 'none';
                    delete draftOverlayEl.dataset.state;
                    draftOverlayEl.innerHTML = '';
                }
                if (onComplete) onComplete(modId);
            }, MOD_DRAFT_EXIT_FADE_MS);
        }, MOD_DRAFT_SELECT_HOLD_MS);
    };

    // Card Click / Tap Listeners
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const modId = btn.getAttribute('data-mod-id');
            handlePick(modId, btn);
        });
    });

    // Keyboard 1, 2, 3 Listeners
    boundKeyHandler = (e) => {
        if (e.key === '1' && choices[0]) handlePick(choices[0].id, buttons[0]);
        else if (e.key === '2' && choices[1]) handlePick(choices[1].id, buttons[1]);
        else if (e.key === '3' && choices[2]) handlePick(choices[2].id, buttons[2]);
    };
    if (typeof window !== 'undefined') {
        window.addEventListener('keydown', boundKeyHandler);
    }
}

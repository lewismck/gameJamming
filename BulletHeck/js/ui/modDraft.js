import { rollModDraft, selectMod, modsState } from '../systems/mods.js';
import { emit } from '../events.js';

let draftOverlayEl = null;
let boundKeyHandler = null;

export function initModDraftDom() {
    if (typeof document !== 'undefined') {
        draftOverlayEl = document.getElementById('modDraftOverlay');
    }
}

export function closeModDraftModal() {
    if (boundKeyHandler && typeof window !== 'undefined') {
        window.removeEventListener('keydown', boundKeyHandler);
        boundKeyHandler = null;
    }
    if (draftOverlayEl) {
        draftOverlayEl.style.display = 'none';
        draftOverlayEl.innerHTML = '';
    }
    modsState.draftActive = false;
}

export function openModDraftModal(player = null, onComplete = null, rng = Math.random) {
    if (!draftOverlayEl) initModDraftDom();
    if (!draftOverlayEl) {
        if (onComplete) onComplete(null);
        return;
    }

    const choices = rollModDraft(3, rng);
    if (!choices || choices.length === 0) {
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

    draftOverlayEl.style.display = 'flex';
    emit('mod:draft_opened', { choices, player });

    const cleanup = () => {
        if (boundKeyHandler && typeof window !== 'undefined') {
            window.removeEventListener('keydown', boundKeyHandler);
            boundKeyHandler = null;
        }
    };

    const handlePick = (modId) => {
        cleanup();
        selectMod(modId, player);
        if (draftOverlayEl) {
            draftOverlayEl.style.display = 'none';
        }
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try { navigator.vibrate(50); } catch (_) {}
        }
        if (onComplete) onComplete(modId);
    };

    // Card Click / Tap Listeners
    const buttons = draftOverlayEl.querySelectorAll('.ram-chip');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const modId = btn.getAttribute('data-mod-id');
            handlePick(modId);
        });
    });

    // Keyboard 1, 2, 3 Listeners
    cleanup();
    boundKeyHandler = (e) => {
        if (e.key === '1' && choices[0]) handlePick(choices[0].id);
        else if (e.key === '2' && choices[1]) handlePick(choices[1].id);
        else if (e.key === '3' && choices[2]) handlePick(choices[2].id);
    };
    if (typeof window !== 'undefined') {
        window.addEventListener('keydown', boundKeyHandler);
    }
}

import { formatArcadeScore } from './hud.js';
import { TOUCH_INSTRUCTIONS_TEXT, KEYBOARD_INSTRUCTIONS_TEXT } from '../constants.js';

export const CRT_STORAGE_KEY = 'bulletHeckCrt';

let scoreTallyRafId = null;

export function isCrtEnabled() {
    try {
        if (typeof localStorage !== 'undefined' && localStorage !== null) {
            const raw = localStorage.getItem(CRT_STORAGE_KEY);
            if (raw === null || raw === undefined) {
                return true; // ON by default
            }
            return raw !== 'off' && raw !== 'false' && raw !== '0';
        }
    } catch (_err) {
        // Ignore storage errors
    }
    return true;
}

export function setCrtEnabled(enabled, buttonEl = null) {
    const next = Boolean(enabled);
    try {
        if (typeof localStorage !== 'undefined' && localStorage !== null) {
            localStorage.setItem(CRT_STORAGE_KEY, next ? 'on' : 'off');
        }
    } catch (_err) {
        // Ignore storage errors
    }
    syncCrtDom(buttonEl, next);
    return next;
}

export function toggleCrt(buttonEl = null) {
    return setCrtEnabled(!isCrtEnabled(), buttonEl);
}

export function syncCrtDom(buttonEl = null, forceState = null) {
    const enabled = forceState !== null ? Boolean(forceState) : isCrtEnabled();
    if (typeof document !== 'undefined') {
        const container = document.getElementById('gameContainer');
        if (container) {
            container.classList.toggle('crt-enabled', enabled);
        }
        if (document.body) {
            document.body.classList.toggle('crt-enabled', enabled);
        }
        const btn = buttonEl || document.getElementById('crtToggleButton');
        if (btn) {
            btn.textContent = enabled ? 'CRT FX: ON' : 'CRT FX: OFF';
            btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        }
    }
    return enabled;
}

export function stopScoreTally() {
    if (scoreTallyRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(scoreTallyRafId);
    }
    scoreTallyRafId = null;
}

export function renderGameOverMenu(titleEl, textEl, newHighEl, score, difficultyTimer, showNewHigh = false, activeMods = []) {
    stopScoreTally();

    if (titleEl) {
        titleEl.className = 'gameover-heading';
        titleEl.innerHTML = `<span class="gameover-slam">GAME OVER</span>`;
    }

    if (newHighEl) {
        newHighEl.textContent = '★ NEW HIGH SCORE! ★';
        newHighEl.style.display = showNewHigh ? 'block' : 'none';
    }

    if (textEl) {
        const paddedScore = formatArcadeScore(score);
        const modsHtml = activeMods && activeMods.length > 0
            ? `<span class="gameover-mods-row">ACTIVE MODS: ${activeMods.map(m => `<span class="mod-chip-pip pip-${m.chip.rarity}">${m.chip.icon}${m.stacks > 1 ? `x${m.stacks}` : ''}</span>`).join(' ')}</span>`
            : '';

        textEl.className = 'gameover-summary';
        textEl.innerHTML =
            `<span class="gameover-score-box">` +
                `<span class="gameover-score-label">FINAL SCORE</span>` +
                `<strong class="gameover-score-digits" data-target="${score}">${paddedScore}</strong>` +
                `<span class="sr-only">Your final score: <strong>${score}</strong>.</span>` +
            `</span>` +
            `<span class="gameover-meta-row">SECTOR TIME / DIFFICULTY: <strong>${difficultyTimer}</strong></span>` +
            modsHtml +
            `<span class="gameover-flavour">THE VOID CLAIMS ANOTHER...</span>`;

        const digitsEl = textEl.querySelector('.gameover-score-digits');
        if (digitsEl && score > 0 && typeof requestAnimationFrame === 'function') {
            const totalFrames = 32;
            let frame = 0;
            const stepTally = () => {
                frame++;
                const t = Math.min(1, frame / totalFrames);
                const eased = 1 - Math.pow(1 - t, 3);
                const currentVal = Math.round(score * eased);
                digitsEl.textContent = formatArcadeScore(currentVal);
                if (frame < totalFrames) {
                    scoreTallyRafId = requestAnimationFrame(stepTally);
                } else {
                    digitsEl.textContent = paddedScore;
                    scoreTallyRafId = null;
                }
            };
            scoreTallyRafId = requestAnimationFrame(stepTally);
        }
    }
}

export function openSettingsMenu(settingsOverlayEl, messageOverlayEl) {
    if (settingsOverlayEl) settingsOverlayEl.style.display = 'flex';
    if (messageOverlayEl) messageOverlayEl.style.display = 'none';
}

export function closeSettingsMenu(settingsOverlayEl, messageOverlayEl, isGameRunning = false) {
    if (settingsOverlayEl) settingsOverlayEl.style.display = 'none';
    if (!isGameRunning && messageOverlayEl) {
        messageOverlayEl.style.display = 'flex';
    }
}

export function renderInstructionsControls(instructionsTextEl, showTouch) {
    if (!instructionsTextEl) return;
    if (showTouch) {
        instructionsTextEl.innerHTML = `<div class="instructions-copy">${TOUCH_INSTRUCTIONS_TEXT}</div>`;
    } else {
        instructionsTextEl.innerHTML =
            `<div class="instructions-copy">` +
                `<p><strong>Keyboard:</strong></p>` +
                `<p><span class="keycap-group"><kbd class="arcade-key">W</kbd><kbd class="arcade-key">A</kbd><kbd class="arcade-key">S</kbd><kbd class="arcade-key">D</kbd></span>: to Move</p>` +
                `<p><span class="keycap-group"><kbd class="arcade-key">↑</kbd><kbd class="arcade-key">←</kbd><kbd class="arcade-key">↓</kbd><kbd class="arcade-key">→</kbd></span>: to Shoot</p>` +
            `</div>`;
    }
}

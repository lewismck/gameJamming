import { formatArcadeScore } from './hud.js';
import { drawEnemyCharacter } from '../render/enemyArt.js';
import { TOUCH_CONTROLS_TEXT, WASD_CONTROLS_TEXT, ALL_PRIDE_FLAGS } from '../constants.js';

const ATTRACT_ARCHETYPES = [
    { type: 'default', shape: 'square', width: 40, height: 40, vx: 0.7, vy: 0.45 },
    { type: 'default', shape: 'triangle', width: 40, height: 40, vx: -0.8, vy: 0.55 },
    { type: 'default', shape: 'oblongRectangle', width: 54, height: 32, vx: 0.9, vy: 0.35 },
    { type: 'default', shape: 'oblongRectangle', width: 32, height: 54, vx: -0.6, vy: 0.5 },
    { type: 'heavy', shape: 'square', width: 48, height: 48, vx: 0.45, vy: 0.3 },
];

let attractRafId = null;
let attractActive = false;
let attractTick = 0;
let attractDrifters = [];
let activeTitlePrideGradient = null;

export function pickRandomTitlePrideGradient(rng = Math.random) {
    const flags = Array.isArray(ALL_PRIDE_FLAGS) && ALL_PRIDE_FLAGS.length > 0
        ? ALL_PRIDE_FLAGS
        : [['rgb(255, 33, 140)', 'rgb(255, 216, 0)', 'rgb(33, 177, 255)']];
    const index = Math.max(0, Math.min(flags.length - 1, Math.floor(rng() * flags.length)));
    const chosen = flags[index];
    // Loop back to the first colour at the end so the animated background-position sweep is seamless
    const stops = [...chosen, chosen[0]];
    activeTitlePrideGradient = `linear-gradient(90deg, ${stops.join(', ')})`;
    return activeTitlePrideGradient;
}

export function getActiveTitlePrideGradient() {
    if (!activeTitlePrideGradient) {
        return pickRandomTitlePrideGradient();
    }
    return activeTitlePrideGradient;
}

export function buildTitleLogoHtml(highScore = 0, prideGradient = null) {
    const hiFormatted = formatArcadeScore(highScore);
    const sweepGradient = prideGradient || getActiveTitlePrideGradient();
    return (
        `<span class="title-logo-wrap" aria-label="Bullet Heck">` +
            `<span class="title-logo-top">BULLET</span>` +
            `<span class="title-logo-bottom">H<span class="logo-buzz">E</span>CK</span>` +
            `<span class="title-pride-sweep" style="background-image: ${sweepGradient};" aria-hidden="true"></span>` +
        `</span>` +
        `<span class="title-hiscore-readout">HI-SCORE <strong class="title-hiscore-digits">${hiFormatted}</strong></span>`
    );
}

export function buildTitleSubtextHtml(isTouch = false) {
    const controlsCopy = isTouch ? TOUCH_CONTROLS_TEXT : WASD_CONTROLS_TEXT;
    return `<span class="title-controls-hint">${controlsCopy}</span>`;
}

export function renderTitleScreenOverlay(titleEl, textEl, { highScore = 0, isTouch = false, newFlag = false, rng = Math.random } = {}) {
    const gradient = newFlag ? pickRandomTitlePrideGradient(rng) : getActiveTitlePrideGradient();
    if (titleEl) {
        titleEl.className = 'title-screen-heading';
        titleEl.innerHTML = buildTitleLogoHtml(highScore, gradient);
    }
    if (textEl) {
        textEl.className = 'title-screen-subtext';
        textEl.innerHTML = buildTitleSubtextHtml(isTouch);
    }
}

export function initAttractDrifters(width = 800, height = 600) {
    attractDrifters = ATTRACT_ARCHETYPES.map((spec, idx) => ({
        x: ((idx + 0.5) / ATTRACT_ARCHETYPES.length) * Math.max(240, width - 60) + 10,
        y: 60 + ((idx * 110) % Math.max(180, height - 140)),
        width: spec.width,
        height: spec.height,
        type: spec.type,
        shape: spec.shape,
        vx: spec.vx,
        vy: spec.vy,
        health: 9,
        maxHealth: 9,
        shootTimer: 90,
        hitFlashTimer: 0,
        pulseTimer: idx * 23,
    }));
}

export function stepAttractDrifters(width = 800, height = 600) {
    if (attractDrifters.length === 0) {
        initAttractDrifters(width, height);
    }
    attractTick++;
    for (let i = 0; i < attractDrifters.length; i++) {
        const d = attractDrifters[i];
        d.x += d.vx + Math.sin((attractTick + i * 30) * 0.02) * 0.3;
        d.y += d.vy;
        d.pulseTimer++;
        d.shootTimer = ((attractTick + i * 40) % 160 < 18) ? 10 : 80;

        if (d.x < -d.width) d.x = width + 8;
        if (d.x > width + 12) d.x = -d.width;
        if (d.y > height + 16) d.y = -d.height;
    }
}

export function drawAttractDrifters(ctx, width = 800, height = 600) {
    if (!ctx) return;
    if (attractDrifters.length === 0) {
        initAttractDrifters(width, height);
    }
    const targetPos = {
        x: width * 0.5 + Math.sin(attractTick * 0.03) * (width * 0.25),
        y: height * 0.78,
    };
    ctx.save();
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < attractDrifters.length; i++) {
        drawEnemyCharacter(ctx, attractDrifters[i], targetPos);
    }
    ctx.restore();
}

export function startAttractMode({ isAllowed, updateAndDraw }) {
    stopAttractMode();
    if (typeof requestAnimationFrame !== 'function') return;
    attractActive = true;

    const tick = () => {
        if (!attractActive) return;
        if (typeof isAllowed === 'function' && !isAllowed()) {
            attractActive = false;
            attractRafId = null;
            return;
        }
        if (typeof updateAndDraw === 'function') {
            updateAndDraw(attractTick);
        }
        attractRafId = requestAnimationFrame(tick);
    };

    attractRafId = requestAnimationFrame(tick);
}

export function stopAttractMode() {
    attractActive = false;
    if (attractRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(attractRafId);
    }
    attractRafId = null;
}

export function isAttractModeRunning() {
    return attractActive;
}

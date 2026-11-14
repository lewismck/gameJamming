import { getSprite, drawSprite } from '../spriteCache.js';
import { PALETTE } from '../palette.js';
import { on } from '../../events.js';
import { gameCanvasWidth, gameCanvasHeight } from '../../constants.js';
import { currentScoreMultiplier } from '../../game.js';

export const MAX_FLOATING_ITEMS = 40;

const COMBO_CALLOUTS = {
    2: { text: 'x2 COMBO!', color: PALETTE.electricCyan, rainbow: false },
    3: { text: 'x3 RADICAL!', color: PALETTE.neonMint, rainbow: false },
    4: { text: 'x4 EXTREME!', color: PALETTE.solarGold, rainbow: false },
    5: { text: 'x5 MAXIMUM HECK!', color: PALETTE.hotPink, rainbow: true },
};

const MULTIPLIER_SCORE_COLORS = {
    1: PALETTE.starWhite,
    2: PALETTE.electricCyan,
    3: PALETTE.neonMint,
    4: PALETTE.solarGold,
    5: PALETTE.hotPink,
};

const pool = Array.from({ length: MAX_FLOATING_ITEMS }, () => ({
    active: false,
    text: '',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    duration: 45,
    color: PALETTE.starWhite,
    fontSize: 12,
    rainbow: false,
    kind: 'score', // 'score' | 'pickup' | 'combo'
}));

let eventsBound = false;
let lastComboMultiplier = 1;

export function getTextSprite(text, color = PALETTE.starWhite, fontSize = 12, rainbow = false) {
    const safeText = String(text || '');
    const key = `fx-text:${safeText}:${color}:${fontSize}:${rainbow ? 1 : 0}`;
    const charWidth = Math.ceil(fontSize * 0.92);
    const width = Math.max(32, safeText.length * charWidth + 20);
    const height = Math.max(24, fontSize + 16);

    return getSprite(key, width, height, (ctx, w, h) => {
        ctx.font = `bold ${fontSize}px "Press Start 2P", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const cx = w / 2;
        const cy = h / 2;

        // Hard 80s arcade block shadow
        ctx.fillStyle = PALETTE.inkBlack;
        ctx.fillText(safeText, cx + 2, cy + 2);

        // Thick dark outline
        ctx.strokeStyle = PALETTE.inkBlack;
        ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.3));
        ctx.lineJoin = 'round';
        ctx.strokeText(safeText, cx, cy);

        // Fill (rainbow gradient or solid neon color)
        if (rainbow) {
            const grad = ctx.createLinearGradient(8, 0, w - 8, 0);
            grad.addColorStop(0, PALETTE.hotPink);
            grad.addColorStop(0.25, PALETTE.solarGold);
            grad.addColorStop(0.5, PALETTE.neonMint);
            grad.addColorStop(0.75, PALETTE.electricCyan);
            grad.addColorStop(1, PALETTE.ultraviolet);
            ctx.fillStyle = grad;
        } else {
            ctx.fillStyle = color;
        }
        ctx.fillText(safeText, cx, cy);
    });
}

export function spawnFloatingText({
    text,
    x,
    y,
    vx = 0,
    vy = -1.1,
    duration = 45,
    color = PALETTE.starWhite,
    fontSize = 11,
    rainbow = false,
    kind = 'score',
}) {
    // Find an inactive slot, or recycle the oldest slot
    let slot = null;
    let oldestSlot = pool[0];
    for (let i = 0; i < pool.length; i++) {
        const candidate = pool[i];
        if (!candidate.active) {
            slot = candidate;
            break;
        }
        if (candidate.age > oldestSlot.age) {
            oldestSlot = candidate;
        }
    }
    if (!slot) {
        slot = oldestSlot;
    }

    slot.active = true;
    slot.text = String(text);
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.age = 0;
    slot.duration = Math.max(10, duration);
    slot.color = color;
    slot.fontSize = fontSize;
    slot.rainbow = Boolean(rainbow);
    slot.kind = kind;
    return slot;
}

export function updateFloatingTexts(dt = 1) {
    for (let i = 0; i < pool.length; i++) {
        const item = pool[i];
        if (!item.active) continue;
        item.age += dt;
        if (item.age >= item.duration) {
            item.active = false;
            continue;
        }
        // Damped upward drift
        const damping = item.kind === 'combo' ? 0.92 : 0.96;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.vy *= damping;
    }
}

export function drawFloatingTexts(ctx) {
    if (!ctx) return;
    for (let i = 0; i < pool.length; i++) {
        const item = pool[i];
        if (!item.active) continue;

        const progress = item.age / item.duration;
        let alpha = 1;
        if (progress > 0.65) {
            alpha = Math.max(0, 1 - (progress - 0.65) / 0.35);
        }

        let scale = 1;
        if (item.kind === 'combo') {
            // Elastic bounce-in over the first 25% of lifetime
            if (progress < 0.22) {
                const t = progress / 0.22;
                scale = 0.4 + Math.sin(t * Math.PI * 0.75) * 0.85;
            } else {
                scale = 1.05 - (progress - 0.22) * 0.12;
            }
        } else if (item.kind === 'pickup') {
            if (progress < 0.18) {
                scale = 0.65 + (progress / 0.18) * 0.45;
            }
        }

        const sprite = getTextSprite(item.text, item.color, item.fontSize, item.rainbow);
        ctx.save();
        ctx.globalAlpha = alpha;
        drawSprite(ctx, sprite, item.x, item.y, 0, scale, scale);
        ctx.restore();
    }
}

export function clearFloatingTexts() {
    for (let i = 0; i < pool.length; i++) {
        pool[i].active = false;
        pool[i].age = 0;
    }
    lastComboMultiplier = 1;
}

export function getActiveFloatingTexts() {
    return pool.filter(item => item.active);
}

export function initFloatingTextEvents() {
    if (eventsBound) return;
    eventsBound = true;

    on('game:start', () => {
        clearFloatingTexts();
    });

    on('enemy:killed', (payload = {}) => {
        const points = payload.points || 100;
        const mult = Math.max(1, Math.min(5, currentScoreMultiplier || 1));
        const color = MULTIPLIER_SCORE_COLORS[mult] || PALETTE.starWhite;
        const isBoss = payload.type === 'boss';
        spawnFloatingText({
            text: `+${points}`,
            x: payload.x ?? (gameCanvasWidth / 2),
            y: payload.y ?? (gameCanvasHeight / 2),
            vx: (Math.random() - 0.5) * 0.4,
            vy: isBoss ? -1.4 : -1.1,
            duration: isBoss ? 70 : 42,
            color: isBoss ? PALETTE.solarGold : color,
            fontSize: isBoss ? 15 : (mult >= 3 ? 12 : 10),
            rainbow: mult >= 5 || isBoss,
            kind: 'score',
        });
    });

    on('combo:changed', (payload = {}) => {
        const mult = payload.multiplier || 1;
        if (mult > lastComboMultiplier && COMBO_CALLOUTS[mult]) {
            const spec = COMBO_CALLOUTS[mult];
            spawnFloatingText({
                text: spec.text,
                x: (gameCanvasWidth || 400) / 2,
                y: Math.max(90, (gameCanvasHeight || 600) * 0.34),
                vx: 0,
                vy: -0.45,
                duration: 65,
                color: spec.color,
                fontSize: mult >= 5 ? 15 : 13,
                rainbow: spec.rainbow,
                kind: 'combo',
            });
        }
        lastComboMultiplier = mult;
    });

    on('powerup:collected', (payload = {}) => {
        const type = payload.type;
        let text = 'POWER UP!';
        let color = PALETTE.electricCyan;
        let rainbow = false;

        if (type === 'curtainShot') {
            text = payload.hasOmniFire ? 'OMNI-FIRE!!' : 'PRIDE POWER!';
            color = PALETTE.hotPink;
            rainbow = true;
        } else if (type === 'shield') {
            text = 'SHIELD UP!';
            color = '#60A5FA';
        } else if (type === 'beamWeapon') {
            text = 'BEAM ME UP!';
            color = PALETTE.electricCyan;
        } else if (type === 'healthBoost') {
            if (payload.overheal) {
                text = `+${payload.overhealScore || 500} OVERHEAL!`;
                color = PALETTE.solarGold;
            } else {
                text = '+1 ENERGY!';
                color = PALETTE.neonMint;
            }
        }

        const x = Math.max(70, Math.min((gameCanvasWidth || 400) - 70, payload.x ?? 200));
        const y = Math.max(50, (payload.y ?? 300) - 10);
        spawnFloatingText({
            text,
            x,
            y,
            vx: 0,
            vy: -0.95,
            duration: 54,
            color,
            fontSize: 11,
            rainbow,
            kind: 'pickup',
        });
    });

    on('drop:emergency', (payload = {}) => {
        const x = Math.max(90, Math.min((gameCanvasWidth || 400) - 90, payload.x ?? 200));
        const y = Math.max(60, (payload.y ?? 300) - 22);
        spawnFloatingText({
            text: 'MEDKIT INBOUND!',
            x,
            y,
            vx: 0,
            vy: -1.1,
            duration: 65,
            color: PALETTE.neonMint,
            fontSize: 12,
            rainbow: false,
            kind: 'combo',
        });
    });

    on('boss:phase', (payload = {}) => {
        const phase = payload.phase || 2;
        const text = phase === 3 ? 'PHASE 3 RAGE!!' : 'PHASE 2!';
        const color = phase === 3 ? PALETTE.dangerRed : PALETTE.solarGold;
        spawnFloatingText({
            text,
            x: payload.boss ? (payload.boss.x + payload.boss.width / 2) : ((gameCanvasWidth || 400) / 2),
            y: payload.boss ? Math.max(60, payload.boss.y - 12) : 100,
            vx: 0,
            vy: -0.6,
            duration: 60,
            color,
            fontSize: phase === 3 ? 15 : 13,
            rainbow: phase === 3,
            kind: 'combo',
        });
    });

    on('bomb:earned', (payload = {}) => {
        spawnFloatingText({
            text: '+1 BOMB!',
            x: (gameCanvasWidth || 400) / 2,
            y: Math.max(80, (gameCanvasHeight || 600) * 0.38),
            vx: 0,
            vy: -0.7,
            duration: 65,
            color: PALETTE.solarGold,
            fontSize: 14,
            rainbow: true,
            kind: 'combo',
        });
    });
}

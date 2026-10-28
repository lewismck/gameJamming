import { getSprite, drawSprite } from '../spriteCache.js';
import { PALETTE, BOSS_NAMES } from '../palette.js';
import { getTextSprite } from './floatingText.js';
import { on } from '../../events.js';

const WARNING_DURATION = 120; // ~2 seconds at 60fps
const CLEAR_DURATION = 105;

let bannerState = {
    active: false,
    mode: 'warning', // 'warning' | 'clear'
    bossName: 'RIDLEE',
    age: 0,
    duration: WARNING_DURATION,
};

let eventsBound = false;

function getHazardStripeTile(colorA = PALETTE.solarGold, colorB = PALETTE.inkBlack) {
    const key = `fx-hazard-tile:${colorA}:${colorB}`;
    return getSprite(key, 64, 10, (ctx, w, h) => {
        ctx.fillStyle = colorB;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = colorA;
        const stripeW = 16;
        for (let x = -h; x < w + h; x += stripeW * 2) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x + stripeW, 0);
            ctx.lineTo(x + stripeW - h, h);
            ctx.lineTo(x - h, h);
            ctx.closePath();
            ctx.fill();
        }
    });
}

export function getBossNameForIndex(index = 0) {
    const safeIdx = Math.max(0, Math.floor(Number(index) || 0));
    return BOSS_NAMES[safeIdx % BOSS_NAMES.length];
}

export function triggerBossWarningBanner(bossIndex = 0, bossEntity = null) {
    const name = getBossNameForIndex(bossIndex);
    if (bossEntity && typeof bossEntity === 'object') {
        bossEntity.bossName = name;
    }
    if (bannerState.active && bannerState.mode === 'warning' && bannerState.bossName === name) {
        return bannerState;
    }
    bannerState.active = true;
    bannerState.mode = 'warning';
    bannerState.bossName = name;
    bannerState.age = 0;
    bannerState.duration = WARNING_DURATION;
    return bannerState;
}

export function triggerSectorClearBanner() {
    bannerState.active = true;
    bannerState.mode = 'clear';
    bannerState.age = 0;
    bannerState.duration = CLEAR_DURATION;
    return bannerState;
}

export function clearBossBanner() {
    bannerState.active = false;
    bannerState.age = 0;
}

export function getBossBannerState() {
    return bannerState;
}

export function updateBossBanner(dt = 1) {
    if (!bannerState.active) return;
    bannerState.age += dt;
    if (bannerState.age >= bannerState.duration) {
        bannerState.active = false;
    }
}

export function drawBossBanner(ctx, canvasWidth = 400, canvasHeight = 600) {
    if (!ctx || !bannerState.active) return;

    const progress = bannerState.age / bannerState.duration;
    // Slide/fade envelope: fast sweep-in first 15%, hold, fast sweep-out last 18%
    let env = 1;
    if (progress < 0.15) {
        env = progress / 0.15;
    } else if (progress > 0.82) {
        env = Math.max(0, 1 - (progress - 0.82) / 0.18);
    }

    const bannerH = 66;
    const centerY = Math.round(canvasHeight * 0.28);
    const topY = centerY - bannerH / 2;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, env));

    const isWarning = bannerState.mode === 'warning';
    const primaryColor = isWarning ? '#FF3B3B' : PALETTE.electricCyan;
    const accentColor = isWarning ? PALETTE.solarGold : PALETTE.neonMint;

    // Backing dark ribbon
    ctx.fillStyle = 'rgba(7, 3, 18, 0.88)';
    ctx.fillRect(0, topY, canvasWidth, bannerH);

    // Top and bottom scrolling hazard stripe bars
    const tile = getHazardStripeTile(accentColor, PALETTE.inkBlack);
    const scrollOffset = Math.floor(bannerState.age * 2.5) % 32;
    for (let x = -64; x < canvasWidth + 64; x += 64) {
        ctx.drawImage(tile.canvas, x + scrollOffset, topY, 64, 8);
        ctx.drawImage(tile.canvas, x - scrollOffset, topY + bannerH - 8, 64, 8);
    }

    // Neon trim lines
    ctx.fillStyle = primaryColor;
    ctx.fillRect(0, topY + 8, canvasWidth, 2);
    ctx.fillRect(0, topY + bannerH - 10, canvasWidth, 2);

    const cx = canvasWidth / 2;

    if (isWarning) {
        // Blinking ⚠ WARNING ⚠ headline
        const flashOn = Math.floor(bannerState.age / 6) % 2 === 0;
        const headerColor = flashOn ? '#FF3B3B' : PALETTE.solarGold;
        const headerSprite = getTextSprite('! WARNING !', headerColor, 14, false);
        drawSprite(ctx, headerSprite, cx, centerY - 10, 0, 1, 1);

        // Typewriter boss parody name reveal
        const fullLabel = bannerState.bossName;
        const typeProgress = Math.min(1, Math.max(0, (bannerState.age - 12) / 38));
        const charCount = Math.max(1, Math.ceil(fullLabel.length * typeProgress));
        const typedText = fullLabel.slice(0, charCount);
        const subSprite = getTextSprite(typedText, PALETTE.starWhite, 11, false);
        drawSprite(ctx, subSprite, cx, centerY + 12, 0, 1, 1);
    } else {
        const clearSprite = getTextSprite('SECTOR CLEAR!', PALETTE.solarGold, 14, true);
        drawSprite(ctx, clearSprite, cx, centerY - 9, 0, 1, 1);

        const warpSprite = getTextSprite('WARP DRIVE ENGAGED', PALETTE.electricCyan, 9, false);
        drawSprite(ctx, warpSprite, cx, centerY + 12, 0, 1, 1);
    }

    ctx.restore();
}

export function initBossBannerEvents() {
    if (eventsBound) return;
    eventsBound = true;

    on('game:start', () => {
        clearBossBanner();
    });

    on('boss:spawned', (payload = {}) => {
        triggerBossWarningBanner(payload.index ?? 0, payload.boss ?? null);
    });

    on('boss:killed', () => {
        triggerSectorClearBanner();
    });
}

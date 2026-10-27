import { drawSprite } from '../spriteCache.js';
import { PALETTE } from '../palette.js';
import { getTextSprite } from './floatingText.js';
import { getBossNameForIndex } from './bossBanner.js';
import { on } from '../../events.js';

let barState = {
    boss: null,
    bossName: 'RIDLEE',
    ghostRatio: 1,
    lastPhaseTier: 3, // 3 (>66%), 2 (33..66%), 1 (<33%)
    phaseFlashTimer: 0,
    hitShakeTimer: 0,
};

let eventsBound = false;

export function attachBossToHealthBar(boss, index = 0) {
    if (!boss) return;
    const name = boss.bossName || getBossNameForIndex(index);
    boss.bossName = name;
    barState.boss = boss;
    barState.bossName = name;
    barState.ghostRatio = 1;
    barState.lastPhaseTier = 3;
    barState.phaseFlashTimer = 0;
    barState.hitShakeTimer = 0;
}

export function clearBossHealthBar() {
    barState.boss = null;
    barState.ghostRatio = 1;
    barState.phaseFlashTimer = 0;
    barState.hitShakeTimer = 0;
}

export function getBossHealthBarState() {
    return barState;
}

export function updateBossHealthBar(enemies = [], dt = 1) {
    if (!barState.boss || !barState.boss.active) {
        const foundBoss = Array.isArray(enemies)
            ? enemies.find(e => e && e.active && e.type === 'boss')
            : null;
        if (foundBoss) {
            attachBossToHealthBar(foundBoss, foundBoss.bossVariant || 0);
        } else {
            barState.boss = null;
            return;
        }
    }

    const boss = barState.boss;
    const maxHp = Math.max(1, boss.maxHealth || 1);
    const hpRatio = Math.max(0, Math.min(1, boss.health / maxHp));

    // Detect phase transitions (66% and 33% armour/hull crack thresholds)
    const currentTier = hpRatio > 0.66 ? 3 : (hpRatio > 0.33 ? 2 : 1);
    if (currentTier < barState.lastPhaseTier) {
        barState.lastPhaseTier = currentTier;
        barState.phaseFlashTimer = 18;
    }

    // Drain ghost bar smoothly toward actual health ratio
    if (barState.ghostRatio > hpRatio) {
        const diff = barState.ghostRatio - hpRatio;
        barState.ghostRatio = Math.max(hpRatio, barState.ghostRatio - Math.max(0.004, diff * 0.08) * dt);
    } else {
        barState.ghostRatio = hpRatio;
    }

    if (barState.phaseFlashTimer > 0) barState.phaseFlashTimer = Math.max(0, barState.phaseFlashTimer - dt);
    if (barState.hitShakeTimer > 0) barState.hitShakeTimer = Math.max(0, barState.hitShakeTimer - dt);
}

export function drawBossHealthBar(ctx, canvasWidth = 400) {
    if (!ctx || !barState.boss || !barState.boss.active) return;

    const boss = barState.boss;
    const maxHp = Math.max(1, boss.maxHealth || 1);
    const hpRatio = Math.max(0, Math.min(1, boss.health / maxHp));

    const barWidth = Math.min(340, Math.max(180, Math.round(canvasWidth * 0.76)));
    const barHeight = 12;
    const shakeX = barState.hitShakeTimer > 0 ? ((barState.hitShakeTimer % 2 === 0 ? 1 : -1) * 2) : 0;
    const barX = Math.round((canvasWidth - barWidth) / 2) + shakeX;
    const barY = 22;

    ctx.save();

    // Nameplate above the bar
    const nameSprite = getTextSprite(barState.bossName, PALETTE.solarGold, 9, false);
    drawSprite(ctx, nameSprite, canvasWidth / 2 + shakeX, 11, 0, 1, 1);

    // Outer armored bezel
    ctx.fillStyle = PALETTE.inkBlack;
    ctx.fillRect(barX - 3, barY - 3, barWidth + 6, barHeight + 6);
    ctx.strokeStyle = barState.phaseFlashTimer > 0 ? PALETTE.electricCyan : PALETTE.hotPink;
    ctx.lineWidth = 2;
    ctx.strokeRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);

    // Dark empty track
    ctx.fillStyle = '#180B2E';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // Trailing damage ghost fill (classic arcade drain)
    const ghostW = Math.round(barWidth * barState.ghostRatio);
    if (ghostW > 0) {
        ctx.fillStyle = PALETTE.solarGold;
        ctx.fillRect(barX, barY, ghostW, barHeight);
    }

    // Active HP fill
    const fillW = Math.round(barWidth * hpRatio);
    if (fillW > 0) {
        const isFlashing = barState.phaseFlashTimer > 0 && Math.floor(barState.phaseFlashTimer / 2) % 2 === 0;
        if (isFlashing) {
            ctx.fillStyle = PALETTE.starWhite;
        } else {
            ctx.fillStyle = hpRatio <= 0.33 ? '#FF3B3B' : PALETTE.hotPink;
        }
        ctx.fillRect(barX, barY, fillW, barHeight);

        // Top specular highlight strip
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(barX, barY, fillW, 3);
    }

    // Segment dividers (10 segments)
    ctx.fillStyle = PALETTE.inkBlack;
    const segCount = 10;
    for (let i = 1; i < segCount; i++) {
        const sx = barX + Math.round((barWidth * i) / segCount);
        ctx.fillRect(sx, barY, 2, barHeight);
    }

    ctx.restore();
}

export function initBossHealthBarEvents() {
    if (eventsBound) return;
    eventsBound = true;

    on('game:start', () => {
        clearBossHealthBar();
    });

    on('boss:spawned', (payload = {}) => {
        if (payload.boss) {
            attachBossToHealthBar(payload.boss, payload.index ?? 0);
        }
    });

    on('enemy:hit', (payload = {}) => {
        if (payload.enemy && payload.enemy.type === 'boss') {
            barState.hitShakeTimer = 6;
        }
    });

    on('boss:killed', () => {
        clearBossHealthBar();
    });
}

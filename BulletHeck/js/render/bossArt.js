import { PALETTE } from './palette.js';
import { getSprite, drawSprite } from './spriteCache.js';

const BOSS_SPRITE_SIZE = 104;

// 3 Cycling Boss Hull Variants (0: RIDLEE / GUNBOAT DIPLOMAT bio-queen, 1: WAYLAND-UTANI / VOIGHT-KAMPFF corporate dreadnought, 2: HYDROGEN SONATA / WINTERMUTE-X AI core)
function getBossHullSprite(variant = 0, damageStage = 0, isFlash = false) {
    const v = ((variant % 3) + 3) % 3;
    return getSprite(`boss-hull-v${v}-d${damageStage}-${isFlash ? 'flash' : 'base'}`, BOSS_SPRITE_SIZE, BOSS_SPRITE_SIZE, (g) => {
        const cx = BOSS_SPRITE_SIZE / 2;
        const cy = BOSS_SPRITE_SIZE / 2;
        g.save();
        g.translate(cx, cy);

        if (v === 0) {
            // Variant 0: RIDLEE — Biomechanical Xenomorph Queen carapace
            g.fillStyle = isFlash ? PALETTE.starWhite : '#991B1B';
            g.strokeStyle = PALETTE.outline;
            g.lineWidth = 3.5;

            // Curved outer horn crests
            g.beginPath();
            g.moveTo(0, -42);
            g.lineTo(36, -24);
            g.lineTo(42, 8);
            g.lineTo(26, 36);
            g.lineTo(-26, 36);
            g.lineTo(-42, 8);
            g.lineTo(-36, -24);
            g.closePath();
            g.fill();
            g.stroke();

            if (!isFlash) {
                // Ribbed biomechanical plating
                g.strokeStyle = PALETTE.hotPink;
                g.lineWidth = 2;
                for (let r = -22; r <= -6; r += 8) {
                    g.beginPath();
                    g.arc(0, r, 24, Math.PI * 1.15, Math.PI * 1.85);
                    g.stroke();
                }
            }
        } else if (v === 1) {
            // Variant 1: RAD MAXX — Chrome & Hazard-Stripe War-Rig Turret
            g.fillStyle = isFlash ? PALETTE.starWhite : '#374151';
            g.strokeStyle = PALETTE.outline;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, 0, 40, 0, Math.PI * 2);
            g.fill();
            g.stroke();

            if (!isFlash) {
                // Hazard yellow/black shoulder chevrons
                g.fillStyle = PALETTE.laserYellow;
                g.fillRect(-36, -14, 12, 28);
                g.fillRect(24, -14, 12, 28);
                g.fillStyle = PALETTE.outline;
                for (let y = -12; y < 12; y += 8) {
                    g.fillRect(-36, y, 12, 4);
                    g.fillRect(24, y, 12, 4);
                }
                // Chrome rim
                g.strokeStyle = PALETTE.electricCyan;
                g.lineWidth = 2;
                g.beginPath();
                g.arc(0, 0, 37, Math.PI * 1.1, Math.PI * 1.9);
                g.stroke();
            }
        } else {
            // Variant 2: DISCO INFERNO — Faceted Mirrorball Mothership
            g.fillStyle = isFlash ? PALETTE.starWhite : '#4C1D95';
            g.strokeStyle = PALETTE.outline;
            g.lineWidth = 3.5;
            g.beginPath();
            g.arc(0, 0, 40, 0, Math.PI * 2);
            g.fill();
            g.stroke();

            if (!isFlash) {
                const tileColors = [PALETTE.hotPink, PALETTE.electricCyan, PALETTE.laserYellow, PALETTE.ultraviolet];
                let cIdx = 0;
                for (let row = -24; row <= 16; row += 12) {
                    for (let col = -24; col <= 16; col += 12) {
                        if (Math.hypot(col + 4, row + 4) < 32) {
                            g.fillStyle = tileColors[cIdx++ % tileColors.length];
                            g.fillRect(col, row, 9, 9);
                        }
                    }
                }
            }
        }

        // Progressive damage cracks
        if (!isFlash && damageStage >= 1) {
            g.strokeStyle = PALETTE.laserYellow;
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(-26, -22);
            g.lineTo(-10, -6);
            g.lineTo(-18, 12);
            g.stroke();
        }
        if (!isFlash && damageStage >= 2) {
            g.strokeStyle = PALETTE.dangerRed;
            g.lineWidth = 2.8;
            g.beginPath();
            g.moveTo(24, -18);
            g.lineTo(8, 2);
            g.lineTo(20, 22);
            g.stroke();
        }

        g.restore();
    });
}

export function drawBossCharacter(context, boss, player, variant = 0) {
    const centerX = boss.x + boss.width / 2;
    const centerY = boss.y + boss.height / 2;
    const isFlash = boss.hitFlashTimer > 0;
    const isTelegraph = boss.shootTimer < 22;
    const maxHp = boss.maxHealth || Math.max(1, boss.health);
    const hpRatio = boss.health / maxHp;
    const damageStage = hpRatio <= 0.33 ? 2 : (hpRatio <= 0.66 ? 1 : 0);

    context.save();
    context.translate(centerX, centerY);

    // Rotating outer gun pods (uses boss.rotationAngle)
    context.save();
    context.rotate(boss.rotationAngle);
    const podColors = [PALETTE.dangerRed, PALETTE.laserYellow, PALETTE.hotPink];
    const podColor = isFlash ? PALETTE.starWhite : podColors[variant % podColors.length];
    for (let i = 0; i < 4; i++) {
        context.rotate(Math.PI / 2);
        context.fillStyle = podColor;
        context.strokeStyle = PALETTE.outline;
        context.lineWidth = 2.5;
        context.beginPath();
        context.arc(41, 0, 8, 0, Math.PI * 2);
        context.fill();
        context.stroke();
    }
    context.restore();

    // Main Boss Hull
    const hullSprite = getBossHullSprite(variant, damageStage, isFlash);
    const scale = boss.width / 80;
    drawSprite(context, hullSprite, 0, 0, 0, scale, scale);

    if (!isFlash) {
        // Giant player-tracking eye
        let lookX = 0;
        let lookY = 4;
        if (player && player.active) {
            const ang = Math.atan2((player.y + player.height / 2) - centerY, (player.x + player.width / 2) - centerX);
            lookX = Math.cos(ang) * 5;
            lookY = Math.sin(ang) * 5;
        }

        context.fillStyle = PALETTE.starWhite;
        context.strokeStyle = PALETTE.outline;
        context.lineWidth = 3;
        context.beginPath();
        context.arc(0, -6 * scale, 14 * scale, 0, Math.PI * 2);
        context.fill();
        context.stroke();

        context.fillStyle = isTelegraph ? PALETTE.laserYellow : PALETTE.dangerRed;
        context.beginPath();
        context.arc(lookX, -6 * scale + lookY, 7.5 * scale, 0, Math.PI * 2);
        context.fill();

        context.fillStyle = PALETTE.outline;
        context.beginPath();
        context.arc(lookX, -6 * scale + lookY, 3.8 * scale, 0, Math.PI * 2);
        context.fill();

        // Snapping mandible / jaw that opens wide before firing 8-way spread
        const jawOpen = isTelegraph ? 8 : 2;
        context.fillStyle = '#0B0620';
        context.strokeStyle = isTelegraph ? PALETTE.laserYellow : PALETTE.hotPink;
        context.lineWidth = 2;
        context.beginPath();
        context.rect(-18 * scale, (14 + jawOpen * 0.3) * scale, 36 * scale, (6 + jawOpen) * scale);
        context.fill();
        context.stroke();

        // Chrome teeth inside jaw
        context.fillStyle = PALETTE.starWhite;
        for (let tx = -14; tx <= 10; tx += 8) {
            context.fillRect(tx * scale, (14 + jawOpen * 0.3) * scale, 4 * scale, 3.5 * scale);
        }
    }

    context.restore();
}

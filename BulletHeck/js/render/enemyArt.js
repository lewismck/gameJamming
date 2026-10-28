import { PALETTE } from './palette.js';
import { getSprite, drawSprite } from './spriteCache.js';

const BASE_SPRITE_SIZE = 64;

export function getEnemyCharacterKind(enemy) {
    if (enemy.type === 'boss') return 'boss';
    if (enemy.type === 'heavy' || enemy.behavior === 'tank') return 'bruiser';
    if (enemy.behavior === 'diver') return 'squiddo';
    if (enemy.behavior === 'sniper') return 'saucy';
    if (enemy.behavior === 'minelayer') return 'wormo';
    if (enemy.behavior === 'swarm') return 'cubert';
    if (enemy.shape === 'triangle') return 'squiddo';
    if (enemy.shape === 'oblongRectangle') {
        return enemy.width >= enemy.height ? 'saucy' : 'wormo';
    }
    return 'cubert';
}

function getAimOffset(enemy, player, maxOffset = 3.5) {
    if (!player || !player.active) return { x: 0, y: maxOffset * 0.6 };
    const ex = enemy.x + enemy.width / 2;
    const ey = enemy.y + enemy.height / 2;
    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const ang = Math.atan2(py - ey, px - ex);
    return {
        x: Math.cos(ang) * maxOffset,
        y: Math.sin(ang) * maxOffset,
    };
}

function drawTrackingEye(ctx, cx, cy, radius, pupilOffset, isTelegraph, isBlink, irisColor = PALETTE.laserYellow) {
    ctx.save();
    ctx.translate(cx, cy);

    if (isBlink) {
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-radius, 0);
        ctx.lineTo(radius, 0);
        ctx.stroke();
        ctx.restore();
        return;
    }

    // Sclera with dark outline
    ctx.fillStyle = PALETTE.starWhite;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (isTelegraph) {
        // Angry squinting eye arc
        ctx.arc(0, 1, radius, 0.15 * Math.PI, 0.95 * Math.PI, false);
        ctx.closePath();
    } else {
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    // Iris + pupil tracking player
    const px = pupilOffset.x;
    const py = isTelegraph ? Math.max(0.5, pupilOffset.y) : pupilOffset.y;
    ctx.fillStyle = isTelegraph ? PALETTE.dangerRed : irisColor;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.outline;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Specular eye glint
    ctx.fillStyle = PALETTE.starWhite;
    ctx.fillRect(px - radius * 0.25, py - radius * 0.25, 2, 2);

    ctx.restore();
}

// ---------------------------------------------------------------------------
// Cached Base Hull Sprites (64x64 reference canvas)
// ---------------------------------------------------------------------------
function getCubertHullSprite(isFlash = false) {
    return getSprite(`enemy-cubert-${isFlash ? 'flash' : 'base'}`, BASE_SPRITE_SIZE, BASE_SPRITE_SIZE, (g) => {
        const cx = 32;
        const cy = 34;
        g.save();
        g.translate(cx, cy);

        // Side ear bolts
        g.fillStyle = isFlash ? PALETTE.starWhite : PALETTE.electricCyan;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 2.5;
        g.fillRect(-25, -5, 5, 10);
        g.strokeRect(-25, -5, 5, 10);
        g.fillRect(20, -5, 5, 10);
        g.strokeRect(20, -5, 5, 10);

        // Antenna stalk
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, -20);
        g.lineTo(0, -28);
        g.stroke();

        // Beveled boxy robot head
        g.fillStyle = isFlash ? PALETTE.starWhite : PALETTE.hotPink;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-16, -20);
        g.lineTo(16, -20);
        g.lineTo(20, -16);
        g.lineTo(20, 16);
        g.lineTo(16, 20);
        g.lineTo(-16, 20);
        g.lineTo(-20, 16);
        g.lineTo(-20, -16);
        g.closePath();
        g.fill();
        g.stroke();

        if (!isFlash) {
            // Inner face plate
            g.fillStyle = '#2D124D';
            g.fillRect(-14, -13, 28, 26);

            // Neon top rim highlight
            g.strokeStyle = '#FF94D6';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(-15, -18);
            g.lineTo(15, -18);
            g.stroke();
        }
        g.restore();
    });
}

function getSquiddoMantleSprite(isFlash = false) {
    return getSprite(`enemy-squiddo-${isFlash ? 'flash' : 'base'}`, BASE_SPRITE_SIZE, BASE_SPRITE_SIZE, (g) => {
        const cx = 32;
        const cy = 28;
        g.save();
        g.translate(cx, cy);

        // Arrowhead squid mantle
        g.fillStyle = isFlash ? PALETTE.starWhite : '#FF2E97';
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, -22);
        g.lineTo(22, 6);
        g.lineTo(14, 14);
        g.lineTo(-14, 14);
        g.lineTo(-22, 6);
        g.closePath();
        g.fill();
        g.stroke();

        if (!isFlash) {
            // Ultraviolet forehead crest
            g.fillStyle = PALETTE.ultraviolet;
            g.beginPath();
            g.moveTo(0, -17);
            g.lineTo(9, -2);
            g.lineTo(-9, -2);
            g.closePath();
            g.fill();

            // Neon cyan edge rim
            g.strokeStyle = PALETTE.electricCyan;
            g.lineWidth = 1.8;
            g.beginPath();
            g.moveTo(-19, 5);
            g.lineTo(0, -20);
            g.lineTo(19, 5);
            g.stroke();
        }
        g.restore();
    });
}

function getSaucyHullSprite(isFlash = false) {
    return getSprite(`enemy-saucy-${isFlash ? 'flash' : 'base'}`, 72, 48, (g) => {
        const cx = 36;
        const cy = 26;
        g.save();
        g.translate(cx, cy);

        // Translucent glass dome + tiny green alien
        g.fillStyle = isFlash ? PALETTE.starWhite : 'rgba(34, 240, 255, 0.45)';
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(0, -4, 14, Math.PI, 0);
        g.closePath();
        g.fill();
        g.stroke();

        if (!isFlash) {
            // Little green alien head inside dome
            g.fillStyle = PALETTE.toxicGreen;
            g.beginPath();
            g.arc(0, -7, 6.5, 0, Math.PI * 2);
            g.fill();
        }

        // Saucer disc body
        g.fillStyle = isFlash ? PALETTE.starWhite : PALETTE.ultraviolet;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(0, 2, 30, 10, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        if (!isFlash) {
            // Hot pink belt rim
            g.strokeStyle = PALETTE.hotPink;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(-27, 2);
            g.lineTo(27, 2);
            g.stroke();
        }
        g.restore();
    });
}

function getBruiserHullSprite(damageStage = 0, isFlash = false) {
    // damageStage: 0 (healthy), 1 (cracked), 2 (heavily cracked, missing plate)
    return getSprite(`enemy-bruiser-${damageStage}-${isFlash ? 'flash' : 'base'}`, BASE_SPRITE_SIZE, BASE_SPRITE_SIZE, (g) => {
        const cx = 32;
        const cy = 32;
        g.save();
        g.translate(cx, cy);

        // Chunky octagonal tank-blob hull
        g.fillStyle = isFlash ? PALETTE.starWhite : '#7E22CE';
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 3.2;
        g.beginPath();
        g.moveTo(-14, -24);
        g.lineTo(14, -24);
        g.lineTo(24, -14);
        g.lineTo(24, 14);
        g.lineTo(14, 24);
        g.lineTo(-14, 24);
        g.lineTo(-24, 14);
        g.lineTo(-24, -14);
        g.closePath();
        g.fill();
        g.stroke();

        if (!isFlash) {
            // Heavy shoulder armour plates (fall off at damageStage === 2)
            g.fillStyle = '#A78BFA';
            g.strokeStyle = PALETTE.outline;
            g.lineWidth = 2;
            if (damageStage < 2) {
                g.fillRect(-23, -12, 8, 24);
                g.strokeRect(-23, -12, 8, 24);
            }
            g.fillRect(15, -12, 8, 24);
            g.strokeRect(15, -12, 8, 24);

            // Angry V-brow ridge
            g.fillStyle = PALETTE.outline;
            g.beginPath();
            g.moveTo(-16, -15);
            g.lineTo(0, -8);
            g.lineTo(16, -15);
            g.lineTo(16, -11);
            g.lineTo(0, -4);
            g.lineTo(-16, -11);
            g.closePath();
            g.fill();

            // Progressive armour cracks
            if (damageStage >= 1) {
                g.strokeStyle = PALETTE.laserYellow;
                g.lineWidth = 2;
                g.beginPath();
                g.moveTo(-14, -18);
                g.lineTo(-6, -8);
                g.lineTo(-11, 2);
                g.stroke();
            }
            if (damageStage >= 2) {
                g.strokeStyle = PALETTE.dangerRed;
                g.lineWidth = 2.2;
                g.beginPath();
                g.moveTo(14, -16);
                g.lineTo(5, -4);
                g.lineTo(12, 9);
                g.lineTo(3, 18);
                g.stroke();
            }
        }
        g.restore();
    });
}

// ---------------------------------------------------------------------------
// Main Enemy Draw Dispatcher
// ---------------------------------------------------------------------------
export function drawEnemyCharacter(context, enemy, player) {
    const centerX = enemy.x + enemy.width / 2;
    const centerY = enemy.y + enemy.height / 2;
    const tick = enemy.pulseTimer || 0;
    const isFlash = enemy.hitFlashTimer > 0;
    const isBehaviorTelegraph = Boolean(
        (enemy.behavior === 'diver' && enemy.diveState === 'telegraph') ||
        (enemy.behavior === 'sniper' && enemy.sniperAimTimer > 0)
    );
    const isTelegraph = enemy.shootTimer < 20 || isBehaviorTelegraph;
    const isBlink = !isTelegraph && (Math.floor((tick + enemy.x) / 10) % 14 === 0);
    const kind = getEnemyCharacterKind(enemy);

    // Squash & stretch reaction when hit
    const squashAmt = enemy.squashTimer > 0 ? Math.sin(enemy.squashTimer * 0.6) * 0.18 : 0;
    const scaleX = (enemy.width / 44) * (1 + squashAmt);
    const scaleY = (enemy.height / 44) * (1 - squashAmt * 0.8);

    context.save();
    context.translate(centerX, centerY);

    // Sniper laser-sight telegraph line (Saucy)
    if (enemy.behavior === 'sniper' && enemy.sniperAimTimer > 0 && typeof enemy.sniperTargetX === 'number') {
        const dx = enemy.sniperTargetX - centerX;
        const dy = enemy.sniperTargetY - centerY;
        const len = Math.max(1, Math.hypot(dx, dy));
        const rayX = (dx / len) * 900;
        const rayY = (dy / len) * 900;
        const blink = enemy.sniperAimTimer < 12 && (enemy.sniperAimTimer % 2 === 0);
        context.save();
        context.strokeStyle = blink ? PALETTE.starWhite : PALETTE.dangerRed;
        context.lineWidth = blink ? 2.4 : 1.5;
        context.globalAlpha = 0.78;
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(rayX, rayY);
        context.stroke();
        context.restore();
    }

    // Diver dash telegraph target chevron (Squiddo)
    if (enemy.behavior === 'diver' && enemy.diveState === 'telegraph') {
        const ang = Math.atan2((enemy.diveVy || 1), (enemy.diveVx || 0));
        context.save();
        context.strokeStyle = tick % 4 < 2 ? PALETTE.solarGold : PALETTE.hotPink;
        context.lineWidth = 2;
        context.globalAlpha = 0.85;
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(Math.cos(ang) * 44, Math.sin(ang) * 44);
        context.stroke();
        context.restore();
    }

    // Warm attack telegraph ring before shooting
    if (isTelegraph && !isFlash) {
        let telePulse;
        if (enemy.behavior === 'diver' && enemy.diveState === 'telegraph') {
            telePulse = 1 - Math.max(0, Math.min(1, (enemy.diveTimer || 0) / 36));
        } else if (enemy.behavior === 'sniper' && enemy.sniperAimTimer > 0) {
            telePulse = 1 - Math.max(0, Math.min(1, (enemy.sniperAimTimer || 0) / 36));
        } else {
            telePulse = 1 - Math.max(0, Math.min(1, (enemy.shootTimer || 0) / 20));
        }
        const radius = Math.max(0, Math.max(enemy.width, enemy.height) * (0.55 + telePulse * 0.15));
        if (radius > 0) {
            context.strokeStyle = (enemy.shootTimer % 4 < 2 || tick % 4 < 2) ? PALETTE.laserYellow : PALETTE.sunsetOrange;
            context.lineWidth = 2;
            context.globalAlpha = 0.65;
            context.beginPath();
            context.arc(0, 0, radius, 0, Math.PI * 2);
            context.stroke();
            context.globalAlpha = 1;
        }
    }

    const pupil = getAimOffset(enemy, player, 3.2);

    if (kind === 'cubert') {
        const sprite = getCubertHullSprite(isFlash);
        drawSprite(context, sprite, 0, 0, 0, scaleX, scaleY);

        if (!isFlash) {
            // Bobbing antenna bulb
            const bulbX = Math.sin(tick * 0.18) * 3;
            context.fillStyle = isTelegraph ? PALETTE.laserYellow : PALETTE.electricCyan;
            context.beginPath();
            context.arc(bulbX * scaleX, -29 * scaleY, 3.5, 0, Math.PI * 2);
            context.fill();

            // Big cyclops eye
            drawTrackingEye(context, 0, -2 * scaleY, 8 * Math.min(scaleX, scaleY), pupil, isTelegraph, isBlink, PALETTE.electricCyan);

            // Robot mouth (widens on telegraph)
            context.fillStyle = isTelegraph ? PALETTE.laserYellow : PALETTE.hotPink;
            if (isTelegraph) {
                context.fillRect(-7 * scaleX, 9 * scaleY, 14 * scaleX, 5 * scaleY);
            } else {
                context.fillRect(-6 * scaleX, 10 * scaleY, 12 * scaleX, 2.5 * scaleY);
            }
        }
    } else if (kind === 'squiddo') {
        // Wiggling sine-wave tentacles drawn behind mantle
        const tentacleColor = isFlash ? PALETTE.starWhite : PALETTE.electricCyan;
        context.strokeStyle = PALETTE.outline;
        context.lineWidth = 5;
        [-9, 0, 9].forEach((tx, idx) => {
            const sway = Math.sin(tick * 0.18 + idx * 1.3) * 4.5;
            context.beginPath();
            context.moveTo(tx * scaleX, 8 * scaleY);
            context.quadraticCurveTo((tx + sway) * scaleX, 16 * scaleY, (tx - sway * 0.6) * scaleX, 23 * scaleY);
            context.stroke();

            context.strokeStyle = tentacleColor;
            context.lineWidth = 2.4;
            context.stroke();
            context.strokeStyle = PALETTE.outline;
            context.lineWidth = 5;
        });

        const sprite = getSquiddoMantleSprite(isFlash);
        drawSprite(context, sprite, 0, 0, 0, scaleX, scaleY);

        if (!isFlash) {
            drawTrackingEye(context, -7 * scaleX, 1 * scaleY, 5.2, pupil, isTelegraph, isBlink, PALETTE.laserYellow);
            drawTrackingEye(context, 7 * scaleX, 1 * scaleY, 5.2, pupil, isTelegraph, isBlink, PALETTE.laserYellow);
            if (isTelegraph) {
                context.fillStyle = PALETTE.sunsetOrange;
                context.beginPath();
                context.arc(0, 9 * scaleY, 4, 0, Math.PI * 2);
                context.fill();
            }
        }
    } else if (kind === 'saucy') {
        const sprite = getSaucyHullSprite(isFlash);
        drawSprite(context, sprite, 0, 0, Math.sin(tick * 0.08) * 0.08, enemy.width / 54, enemy.height / 36);

        if (!isFlash) {
            // Alien eyes inside dome
            drawTrackingEye(context, -3.5, -5, 3, pupil, isTelegraph, isBlink, PALETTE.outline);
            drawTrackingEye(context, 3.5, -5, 3, pupil, isTelegraph, isBlink, PALETTE.outline);

            // Rotating rim lights along saucer belt
            const lightColors = [PALETTE.laserYellow, PALETTE.electricCyan, PALETTE.hotPink, PALETTE.toxicGreen];
            const step = Math.floor(tick / 6);
            for (let i = -2; i <= 2; i++) {
                context.fillStyle = lightColors[(i + 2 + step) % lightColors.length];
                context.beginPath();
                context.arc(i * (enemy.width * 0.16), 2, 2.5, 0, Math.PI * 2);
                context.fill();
            }
        }
    } else if (kind === 'wormo') {
        // 3 stacked caterpillar segments bobbing out of phase
        const segR = Math.min(enemy.width * 0.42, enemy.height * 0.2);
        const segColors = ['#FF2E97', '#9D4DFF', '#22F0FF'];
        for (let s = 2; s >= 0; s--) {
            const swayX = Math.sin(tick * 0.14 + s * 1.1) * 4;
            const sy = (s - 1) * (segR * 1.45);
            context.fillStyle = isFlash ? PALETTE.starWhite : segColors[s];
            context.strokeStyle = PALETTE.outline;
            context.lineWidth = 2.5;
            context.beginPath();
            context.arc(swayX, sy, segR, 0, Math.PI * 2);
            context.fill();
            context.stroke();

            if (s === 0 && !isFlash) {
                drawTrackingEye(context, swayX - segR * 0.38, sy - 1, segR * 0.36, pupil, isTelegraph, isBlink, PALETTE.laserYellow);
                drawTrackingEye(context, swayX + segR * 0.38, sy - 1, segR * 0.36, pupil, isTelegraph, isBlink, PALETTE.laserYellow);
                if (isTelegraph) {
                    context.fillStyle = PALETTE.laserYellow;
                    context.beginPath();
                    context.arc(swayX, sy + segR * 0.45, segR * 0.28, 0, Math.PI * 2);
                    context.fill();
                }
            }
        }
    } else if (kind === 'bruiser') {
        const maxHp = enemy.maxHealth || Math.max(1, enemy.health);
        const hpRatio = enemy.health / maxHp;
        const damageStage = hpRatio <= 0.35 ? 2 : (hpRatio <= 0.7 ? 1 : 0);
        const sprite = getBruiserHullSprite(damageStage, isFlash);
        drawSprite(context, sprite, 0, 0, 0, scaleX, scaleY);

        if (!isFlash) {
            // Exposed pulsing core
            const corePulse = 1 + Math.sin(tick * 0.16) * 0.22;
            context.fillStyle = isTelegraph ? PALETTE.laserYellow : PALETTE.hotPink;
            context.strokeStyle = PALETTE.outline;
            context.lineWidth = 2;
            context.beginPath();
            context.arc(0, 7 * scaleY, 6.5 * corePulse * Math.min(scaleX, scaleY), 0, Math.PI * 2);
            context.fill();
            context.stroke();

            // Twin angry eyes under V-brow
            drawTrackingEye(context, -8 * scaleX, -4 * scaleY, 5.2, pupil, true, isBlink, PALETTE.dangerRed);
            drawTrackingEye(context, 8 * scaleX, -4 * scaleY, 5.2, pupil, true, isBlink, PALETTE.dangerRed);
        }
    }

    context.restore();
}

// ---------------------------------------------------------------------------
// Warm High-Contrast Enemy Bullets (Diamond Shard, Heavy Ringed Orb, Boss Star)
// ---------------------------------------------------------------------------
function getEnemyShardSprite(color = '#FF8A3D', size = 10) {
    const dim = Math.max(18, size * 2.2);
    return getSprite(`enemy-bullet-shard-${color}-${size}`, dim, dim, (g) => {
        const c = dim / 2;
        const r = size * 0.7;

        const glow = g.createRadialGradient(c, c, 1, c, c, dim * 0.46);
        glow.addColorStop(0, 'rgba(255, 138, 61, 0.5)');
        glow.addColorStop(1, 'rgba(11, 6, 32, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, dim, dim);

        // 4-point diamond shard with 2px dark outline
        g.fillStyle = PALETTE.sunsetOrange;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(c, c - r);
        g.lineTo(c + r * 0.75, c);
        g.lineTo(c, c + r);
        g.lineTo(c - r * 0.75, c);
        g.closePath();
        g.fill();
        g.stroke();

        // Hot white-yellow core
        g.fillStyle = PALETTE.starWhite;
        g.beginPath();
        g.arc(c, c, r * 0.32, 0, Math.PI * 2);
        g.fill();
    });
}

function getEnemyHeavySawSprite(size = 16) {
    const dim = Math.max(28, size * 2.2);
    return getSprite(`enemy-bullet-heavy-saw-${size}`, dim, dim, (g) => {
        const c = dim / 2;
        const outerR = size * 0.68;
        const midR = size * 0.42;
        const innerR = size * 0.25;
        const blades = 4;

        // Warm danger glow
        const glow = g.createRadialGradient(c, c, 1, c, c, dim * 0.48);
        glow.addColorStop(0, 'rgba(255, 51, 85, 0.55)');
        glow.addColorStop(1, 'rgba(11, 6, 32, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, dim, dim);

        // Hooked 4-blade serrated buzzsaw / shuriken (unmistakably sharp, never confused with round power-ups)
        g.fillStyle = PALETTE.dangerRed;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < blades; i++) {
            const baseAng = (i * Math.PI * 2) / blades;
            const tipAng = baseAng + 0.22;
            const notchAng = baseAng + (Math.PI / blades);
            const nextBase = ((i + 1) * Math.PI * 2) / blades;

            const x0 = c + Math.cos(baseAng) * midR;
            const y0 = c + Math.sin(baseAng) * midR;
            const xTip = c + Math.cos(tipAng) * outerR;
            const yTip = c + Math.sin(tipAng) * outerR;
            const xNotch = c + Math.cos(notchAng) * innerR;
            const yNotch = c + Math.sin(notchAng) * innerR;
            const xNext = c + Math.cos(nextBase) * midR;
            const yNext = c + Math.sin(nextBase) * midR;

            if (i === 0) g.moveTo(x0, y0);
            g.lineTo(xTip, yTip);
            g.lineTo(xNotch, yNotch);
            g.lineTo(xNext, yNext);
        }
        g.closePath();
        g.fill();
        g.stroke();

        // Laser-yellow blade edge highlights
        g.strokeStyle = PALETTE.laserYellow;
        g.lineWidth = 1.4;
        for (let i = 0; i < blades; i++) {
            const baseAng = (i * Math.PI * 2) / blades;
            const tipAng = baseAng + 0.22;
            g.beginPath();
            g.moveTo(c + Math.cos(baseAng) * midR, c + Math.sin(baseAng) * midR);
            g.lineTo(c + Math.cos(tipAng) * (outerR - 1), c + Math.sin(tipAng) * (outerR - 1));
            g.stroke();
        }

        // White-hot center core
        g.fillStyle = PALETTE.starWhite;
        g.beginPath();
        g.arc(c, c, innerR * 0.75, 0, Math.PI * 2);
        g.fill();
    });
}

function getEnemyBossStarSprite(size = 20) {
    const dim = Math.max(32, size * 2);
    return getSprite(`enemy-bullet-boss-${size}`, dim, dim, (g) => {
        const c = dim / 2;
        const outerR = size * 0.62;
        const innerR = size * 0.28;
        const spikes = 6;

        g.fillStyle = PALETTE.laserYellow;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 2;
        g.beginPath();
        for (let i = 0; i < spikes * 2; i++) {
            const r = i % 2 === 0 ? outerR : innerR;
            const ang = (i * Math.PI) / spikes;
            const x = c + Math.cos(ang) * r;
            const y = c + Math.sin(ang) * r;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
        }
        g.closePath();
        g.fill();
        g.stroke();

        g.fillStyle = PALETTE.dangerRed;
        g.beginPath();
        g.arc(c, c, innerR * 0.85, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = PALETTE.starWhite;
        g.beginPath();
        g.arc(c, c, innerR * 0.45, 0, Math.PI * 2);
        g.fill();
    });
}

export function drawEnemyBullet(context, bullet) {
    const centerX = bullet.x + (bullet.shape === 'circle' ? bullet.radius : bullet.width / 2);
    const centerY = bullet.y + (bullet.shape === 'circle' ? bullet.radius : bullet.height / 2);

    if (bullet.shape === 'circle' && bullet.width >= 19) {
        const sprite = getEnemyBossStarSprite(bullet.width);
        drawSprite(context, sprite, centerX, centerY, bullet.angle);
    } else if (bullet.shape === 'circle') {
        const sprite = getEnemyHeavySawSprite(bullet.width);
        drawSprite(context, sprite, centerX, centerY, bullet.angle * 1.8);
    } else {
        const sprite = getEnemyShardSprite(bullet.color, bullet.width || 10);
        drawSprite(context, sprite, centerX, centerY, bullet.angle);
    }
}

// ---------------------------------------------------------------------------
// Arcade Pickup Capsules (PowerUps — enlarged visual size for mobile clarity)
// ---------------------------------------------------------------------------
function getPowerUpCapsuleSprite(type, color) {
    const dim = 42;
    return getSprite(`powerup-capsule-lg-${type}-${color}`, dim, dim, (g) => {
        const cx = dim / 2;
        const cy = dim / 2;

        // Baked radial glow
        const glow = g.createRadialGradient(cx, cy, 3, cx, cy, 20);
        glow.addColorStop(0, color);
        glow.addColorStop(1, 'rgba(11, 6, 32, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, dim, dim);

        // Rounded arcade capsule frame with 2.5px dark outline (radius 14px -> 28px visual diameter)
        g.fillStyle = '#160F29';
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(cx, cy, 14, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Coloured neon inner rim
        g.strokeStyle = color;
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(cx, cy, 12, 0, Math.PI * 2);
        g.stroke();

        // Bold emblem inside capsule
        g.fillStyle = color;
        if (type === 'curtainShot') {
            // 4-point star
            g.beginPath();
            g.moveTo(cx, cy - 8.5);
            g.lineTo(cx + 3, cy - 3);
            g.lineTo(cx + 8.5, cy);
            g.lineTo(cx + 3, cy + 3);
            g.lineTo(cx, cy + 8.5);
            g.lineTo(cx - 3, cy + 3);
            g.lineTo(cx - 8.5, cy);
            g.lineTo(cx - 3, cy - 3);
            g.closePath();
            g.fill();
        } else if (type === 'healthBoost') {
            // Bold arcade cross emblem
            g.fillRect(cx - 2.6, cy - 7.5, 5.2, 15);
            g.fillRect(cx - 7.5, cy - 2.6, 15, 5.2);
        } else if (type === 'shield') {
            // Hex shield crest
            g.strokeStyle = PALETTE.starWhite;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(cx, cy - 7.5);
            g.lineTo(cx + 6.8, cy - 3.5);
            g.lineTo(cx + 5.5, cy + 5.2);
            g.lineTo(cx, cy + 8);
            g.lineTo(cx - 5.5, cy + 5.2);
            g.lineTo(cx - 6.8, cy - 3.5);
            g.closePath();
            g.fill();
            g.stroke();
        } else if (type === 'beamWeapon') {
            // Focused laser lance icon
            g.fillRect(cx - 2.5, cy - 8, 5, 16);
            g.fillStyle = PALETTE.starWhite;
            g.beginPath();
            g.arc(cx, cy - 5.2, 3, 0, Math.PI * 2);
            g.fill();
        }

        // Specular top-left glint
        g.fillStyle = PALETTE.starWhite;
        g.fillRect(cx - 8, cy - 8, 2.5, 2.5);
    });
}

export function drawPowerUpCapsule(context, powerUp) {
    const cx = powerUp.x + powerUp.width / 2;
    const cy = powerUp.y + powerUp.height / 2 + Math.sin(powerUp.animationTimer * 0.12) * 2;
    const sprite = getPowerUpCapsuleSprite(powerUp.type, powerUp.color);
    drawSprite(context, sprite, cx, cy, 0, powerUp.pulseScale, powerUp.pulseScale);
}

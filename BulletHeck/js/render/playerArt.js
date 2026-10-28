import { PALETTE } from './palette.js';
import { getSprite, drawSprite } from './spriteCache.js';
import { PAN_COLORS } from '../constants.js';
import { heckState } from '../systems/grazeBomb.js';

const SHIP_SPRITE_SIZE = 48;

function drawHullPath(g) {
    // Classic 80s arcade twin-stick fighter silhouette (centred at 0, 0, facing UP -Y)
    g.beginPath();
    g.moveTo(0, -20);          // Nose tip
    g.lineTo(5, -11);          // Forward fuselage right
    g.lineTo(19, 4);           // Swept wingtip right leading edge
    g.lineTo(20, 12);          // Wingtip outer pod right
    g.lineTo(11, 10);          // Wing trailing notch right
    g.lineTo(7, 16);           // Right thruster housing
    g.lineTo(3, 14);           // Inner nozzle right
    g.lineTo(0, 17);           // Rear center tail fin
    g.lineTo(-3, 14);          // Inner nozzle left
    g.lineTo(-7, 16);          // Left thruster housing
    g.lineTo(-11, 10);         // Wing trailing notch left
    g.lineTo(-20, 12);         // Wingtip outer pod left
    g.lineTo(-19, 4);          // Swept wingtip left leading edge
    g.lineTo(-5, -11);         // Forward fuselage left
    g.closePath();
}

export function getPlayerShipSprite(stripeColors = PAN_COLORS, lowHpBlink = false, isWhiteFlash = false) {
    const s0 = stripeColors[0] || PAN_COLORS[0];
    const s1 = stripeColors[1] || PAN_COLORS[1];
    const s2 = stripeColors[2] || PAN_COLORS[2];
    const key = isWhiteFlash
        ? 'player-ship-whiteflash'
        : `player-ship-${s0}-${s1}-${s2}-${lowHpBlink ? 'low' : 'ok'}`;

    return getSprite(key, SHIP_SPRITE_SIZE, SHIP_SPRITE_SIZE, (g) => {
        const cx = SHIP_SPRITE_SIZE / 2;
        const cy = SHIP_SPRITE_SIZE / 2;
        g.save();
        g.translate(cx, cy);

        if (isWhiteFlash) {
            drawHullPath(g);
            g.fillStyle = PALETTE.starWhite;
            g.fill();
            g.lineWidth = 2.5;
            g.strokeStyle = PALETTE.electricCyan;
            g.stroke();
            g.restore();
            return;
        }

        // Subtle baked neon aura underneath ship
        const aura = g.createRadialGradient(0, 0, 4, 0, 0, 22);
        aura.addColorStop(0, 'rgba(34, 240, 255, 0.28)');
        aura.addColorStop(1, 'rgba(34, 240, 255, 0)');
        g.fillStyle = aura;
        g.beginPath();
        g.arc(0, 0, 22, 0, Math.PI * 2);
        g.fill();

        // Twin rear engine bells
        g.fillStyle = '#1E1B4B';
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 2;
        [-5, 5].forEach(nx => {
            g.beginPath();
            g.rect(nx - 2.5, 13, 5, 5);
            g.fill();
            g.stroke();
        });

        // Main hull base + dark 2.5px outline
        drawHullPath(g);
        g.fillStyle = '#10B981'; // Emerald retro hull
        g.fill();
        g.lineWidth = 2.5;
        g.strokeStyle = PALETTE.outline;
        g.stroke();

        // Clip to hull for racing stripes & shading
        g.save();
        drawHullPath(g);
        g.clip();

        // Pride / Pan racing stripes across wings
        const stripes = [
            { y: 1, h: 3, color: s0 },
            { y: 4, h: 3, color: s1 },
            { y: 7, h: 3, color: s2 },
        ];
        stripes.forEach(st => {
            g.fillStyle = st.color;
            g.fillRect(-21, st.y, 42, st.h);
        });

        // Elevated center fuselage spine
        g.fillStyle = '#34D399';
        g.beginPath();
        g.moveTo(0, -19);
        g.lineTo(6, -6);
        g.lineTo(5, 14);
        g.lineTo(-5, 14);
        g.lineTo(-6, -6);
        g.closePath();
        g.fill();
        g.lineWidth = 1.5;
        g.strokeStyle = PALETTE.outline;
        g.stroke();
        g.restore();

        // Neon cyan leading-edge rim highlight
        g.strokeStyle = PALETTE.electricCyan;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-18, 4);
        g.lineTo(-5, -11);
        g.lineTo(0, -19);
        g.lineTo(5, -11);
        g.lineTo(18, 4);
        g.stroke();

        // Wingtip laser pods
        g.fillStyle = PALETTE.laserYellow;
        g.fillRect(-20, 4, 2.5, 6);
        g.fillRect(17.5, 4, 2.5, 6);

        // Bubble canopy
        g.fillStyle = lowHpBlink ? PALETTE.dangerRed : PALETTE.electricCyan;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(0, -2, 4.2, 6.8, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Tiny pilot helmet silhouette inside canopy
        g.fillStyle = '#0B0620';
        g.beginPath();
        g.arc(0, -1, 2.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = PALETTE.laserYellow;
        g.fillRect(-1.5, -2, 3, 1.3); // Visor

        // Specular canopy shine
        g.strokeStyle = PALETTE.starWhite;
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(-1.2, -3.5, 2.5, Math.PI * 0.9, Math.PI * 1.55);
        g.stroke();

        g.restore();
    });
}

function getFlameSprite(frameIdx, color) {
    const f = frameIdx % 4;
    return getSprite(`player-flame-${f}-${color}`, 24, 28, (g) => {
        const cx = 12;
        const len = 13 + (f % 2) * 4;
        const spread = 4 + (f === 1 ? 1.5 : 0);

        const glow = g.createRadialGradient(cx, 8, 1, cx, 10, 12);
        glow.addColorStop(0, color);
        glow.addColorStop(1, 'rgba(11, 6, 32, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, 24, 28);

        g.fillStyle = color;
        g.beginPath();
        g.moveTo(cx - spread, 2);
        g.lineTo(cx, 2 + len);
        g.lineTo(cx + spread, 2);
        g.closePath();
        g.fill();

        g.fillStyle = PALETTE.starWhite;
        g.beginPath();
        g.moveTo(cx - spread * 0.5, 2);
        g.lineTo(cx, 2 + len * 0.6);
        g.lineTo(cx + spread * 0.5, 2);
        g.closePath();
        g.fill();
    });
}

function getMuzzleFlashSprite() {
    return getSprite('player-muzzle-flash', 24, 24, (g) => {
        const cx = 12;
        const cy = 12;
        const grad = g.createRadialGradient(cx, cy, 1, cx, cy, 11);
        grad.addColorStop(0, PALETTE.starWhite);
        grad.addColorStop(0.45, PALETTE.electricCyan);
        grad.addColorStop(1, 'rgba(34, 240, 255, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(cx, cy, 11, 0, Math.PI * 2);
        g.fill();

        // 4-point star spikes
        g.fillStyle = PALETTE.starWhite;
        g.beginPath();
        for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2;
            g.moveTo(cx + Math.cos(ang) * 10, cy + Math.sin(ang) * 10);
            g.lineTo(cx + Math.cos(ang + 0.4) * 2.5, cy + Math.sin(ang + 0.4) * 2.5);
            g.lineTo(cx + Math.cos(ang + Math.PI / 2) * 10, cy + Math.sin(ang + Math.PI / 2) * 10);
        }
        g.fill();
    });
}

function getOmniPipSprite() {
    return getSprite('player-omni-pip', 14, 14, (g) => {
        const cx = 7;
        const cy = 7;
        g.fillStyle = PALETTE.outline;
        g.beginPath();
        g.arc(cx, cy, 5, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = PALETTE.laserYellow;
        g.beginPath();
        g.arc(cx, cy, 3.5, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = PALETTE.starWhite;
        g.fillRect(cx - 1, cy - 1, 2, 2);
    });
}

export function drawPlayerShield(context, centerX, centerY, radius, pulseAngle, shieldTimer = 600) {
    // Blink warning in final 2 seconds
    if (shieldTimer < 120 && Math.floor(shieldTimer / 4) % 2 === 0) {
        return;
    }

    const colorIndex = Math.floor((pulseAngle / (Math.PI * 2)) * PAN_COLORS.length) % PAN_COLORS.length;
    const primaryColor = PAN_COLORS[(colorIndex + PAN_COLORS.length) % PAN_COLORS.length];

    context.save();
    context.translate(centerX, centerY);

    // Subtle inner dome fill
    context.fillStyle = primaryColor;
    context.globalAlpha = 0.12 + Math.sin(pulseAngle * 2) * 0.04;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fill();

    // Rotating segmented hex-arc barrier in PAN_COLORS
    const segments = 6;
    const gap = 0.14;
    const segArc = (Math.PI * 2) / segments;
    context.lineWidth = 3.2 + Math.sin(pulseAngle * 3) * 0.8;
    context.globalAlpha = 0.85;

    for (let i = 0; i < segments; i++) {
        const start = pulseAngle * 0.6 + i * segArc + gap;
        const end = start + segArc - gap * 2;
        context.strokeStyle = PAN_COLORS[i % PAN_COLORS.length];
        context.beginPath();
        context.arc(0, 0, radius, start, end);
        context.stroke();
    }

    // Inner crisp hex wireframe
    context.strokeStyle = PALETTE.starWhite;
    context.lineWidth = 1;
    context.globalAlpha = 0.35;
    context.beginPath();
    for (let i = 0; i < segments; i++) {
        const ang = -pulseAngle * 0.4 + i * segArc;
        const hx = Math.cos(ang) * (radius - 4);
        const hy = Math.sin(ang) * (radius - 4);
        if (i === 0) context.moveTo(hx, hy);
        else context.lineTo(hx, hy);
    }
    context.closePath();
    context.stroke();

    context.restore();
}

export function drawPlayerBeam(context, beamAngle, tick = 0) {
    context.save();
    context.rotate(beamAngle);

    const beamLength = 2000;
    const pulse = Math.sin(tick * 0.35);
    const startWidth = 8 + pulse * 1.5;
    const endWidth = 44 + pulse * 6;

    // Additive blending for neon laser intensity (no shadowBlur!)
    context.globalCompositeOperation = 'lighter';

    // Outer plasma sheath
    context.fillStyle = 'rgba(34, 240, 255, 0.28)';
    context.beginPath();
    context.moveTo(0, -startWidth * 0.9);
    context.lineTo(beamLength, -endWidth * 0.75);
    context.lineTo(beamLength, endWidth * 0.75);
    context.lineTo(0, startWidth * 0.9);
    context.closePath();
    context.fill();

    // Mid magenta/cyan harmonic ribbon
    context.fillStyle = 'rgba(255, 46, 151, 0.32)';
    context.beginPath();
    context.moveTo(0, -startWidth * 0.5);
    context.lineTo(beamLength, -endWidth * 0.38);
    context.lineTo(beamLength, endWidth * 0.38);
    context.lineTo(0, startWidth * 0.5);
    context.closePath();
    context.fill();

    // Hot white-cyan core
    context.fillStyle = PALETTE.starWhite;
    context.beginPath();
    context.moveTo(0, -startWidth * 0.25);
    context.lineTo(beamLength, -endWidth * 0.14);
    context.lineTo(beamLength, endWidth * 0.14);
    context.lineTo(0, startWidth * 0.25);
    context.closePath();
    context.fill();

    // Nose emitter charge flare
    context.fillStyle = PALETTE.electricCyan;
    context.beginPath();
    context.arc(10, 0, 8 + pulse * 2, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.starWhite;
    context.beginPath();
    context.arc(10, 0, 4, 0, Math.PI * 2);
    context.fill();

    context.restore();
}

export function drawPlayerShip(context, player, prideColors = [], shieldPulseAngle = 0) {
    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;
    const tick = player.renderTick || 0;

    if (player.hasShield) {
        drawPlayerShield(context, centerX, centerY, player.shieldRadius, shieldPulseAngle, player.shieldTimer);
    }

    context.save();
    context.translate(centerX, centerY);

    // Exploding state: expanding shockwave rings + spinning hull shards
    if (player.isExploding) {
        const progress = 1 - (player.explosionTimer / Math.max(1, player.explosionDuration));
        const ringR = 8 + progress * 58;

        context.strokeStyle = PALETTE.laserYellow;
        context.lineWidth = Math.max(1, (1 - progress) * 5);
        context.beginPath();
        context.arc(0, 0, ringR, 0, Math.PI * 2);
        context.stroke();

        context.strokeStyle = PALETTE.hotPink;
        context.lineWidth = Math.max(1, (1 - progress) * 3);
        context.beginPath();
        context.arc(0, 0, ringR * 0.65, 0, Math.PI * 2);
        context.stroke();

        // 8 spinning hull debris shards
        const shardColors = [PALETTE.electricCyan, '#10B981', PALETTE.hotPink, PALETTE.laserYellow];
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + progress * 1.2;
            const dist = progress * (32 + (i % 3) * 14);
            context.save();
            context.translate(Math.cos(ang) * dist, Math.sin(ang) * dist);
            context.rotate(progress * 6 * (i % 2 === 0 ? 1 : -1));
            context.globalAlpha = Math.max(0, 1 - progress);
            context.fillStyle = shardColors[i % shardColors.length];
            context.strokeStyle = PALETTE.outline;
            context.lineWidth = 1.5;
            context.beginPath();
            context.moveTo(0, -5);
            context.lineTo(4, 4);
            context.lineTo(-4, 4);
            context.closePath();
            context.fill();
            context.stroke();
            context.restore();
        }
        context.restore();
        return;
    }

    // Banking squash & roll based on horizontal velocity vx
    const vx = player.vx || 0;
    const vy = player.vy || 0;
    const speedMag = Math.hypot(vx, vy);
    const bankSquashX = 1 - Math.min(0.22, Math.abs(vx) * 0.035);
    const bankRoll = (vx / Math.max(1, player.maxSpeed || 6)) * 0.16;

    // Animated twin engine flame plumes behind ship
    const flameFrame = Math.floor(tick / 3) % 4;
    const flameColor = PAN_COLORS[flameFrame % PAN_COLORS.length];
    const flameSprite = getFlameSprite(flameFrame, flameColor);
    const flameScaleY = 0.75 + Math.min(1, speedMag / 5) * 0.75;
    drawSprite(context, flameSprite, -5 * bankSquashX, 19, bankRoll, 0.75, flameScaleY);
    drawSprite(context, flameSprite, 5 * bankSquashX, 19, bankRoll, 0.75, flameScaleY);

    // Determine wing stripe palette & hit/low-HP states
    const stripeColors = (player.hasCurtainPowerUp && prideColors && prideColors.length >= 3)
        ? prideColors
        : PAN_COLORS;
    const isWhiteFlash = player.invincibilityTimer > 0 && Math.floor(player.invincibilityTimer / 4) % 2 === 0;
    const lowHpBlink = player.health === 1 && Math.floor(tick / 8) % 2 === 0;

    const shipSprite = getPlayerShipSprite(stripeColors, lowHpBlink, isWhiteFlash);
    drawSprite(context, shipSprite, 0, 0, bankRoll, bankSquashX, 1);

    // Rotatable twin-stick nose turret
    const aimAngle = typeof player.aimAngle === 'number' ? player.aimAngle : -Math.PI / 2;
    context.save();
    context.rotate(aimAngle + Math.PI / 2); // 0 when aiming UP (-PI/2)
    context.fillStyle = PALETTE.electricCyan;
    context.strokeStyle = PALETTE.outline;
    context.lineWidth = 1.5;
    context.fillRect(-3, -21, 2, 6);
    context.fillRect(1, -21, 2, 6);
    context.strokeRect(-3, -21, 2, 6);
    context.strokeRect(1, -21, 2, 6);

    if (player.muzzleFlashTimer > 0) {
        drawSprite(context, getMuzzleFlashSprite(), 0, -23, tick * 0.3, 0.9, 0.9);
    }
    context.restore();

    // Omni-fire orbiting satellite pips
    if (player.hasCurtainPowerUp && player.hasOmniFire) {
        const pipSprite = getOmniPipSprite();
        const orbitR = 24;
        for (let i = 0; i < 4; i++) {
            const ang = tick * 0.08 + (i * Math.PI) / 2;
            drawSprite(context, pipSprite, Math.cos(ang) * orbitR, Math.sin(ang) * orbitR);
        }
    }

    // Active beam weapon
    if (player.hasBeamPowerUp && player.beamActive) {
        drawPlayerBeam(context, player.beamAngle, tick);
    }

    // Genre-standard player hitbox "core" dot
    const isGrazeActive = (heckState?.grazePulseTimer || 0) > 0;
    const corePulse = isGrazeActive ? 1.6 : (1 + Math.sin(tick * 0.12) * 0.18);
    context.save();
    context.fillStyle = isGrazeActive ? PALETTE.laserYellow : PALETTE.starWhite;
    context.strokeStyle = isGrazeActive ? PALETTE.hotPink : PALETTE.electricCyan;
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(0, 0, 3.2 * corePulse, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.restore();

    context.restore();
}

// ---------------------------------------------------------------------------
// Player Bullet Sprite (elongated neon bolt rotated along velocity, no shadowBlur)
// ---------------------------------------------------------------------------
export function getPlayerBulletSprite(color = '#22D3EE', size = 8) {
    const w = Math.max(16, size * 2.5);
    const h = Math.max(12, size * 1.8);
    return getSprite(`player-bullet-${color}-${size}`, w, h, (g) => {
        const cx = w / 2;
        const cy = h / 2;

        // Baked radial glow halo
        const glow = g.createRadialGradient(cx, cy, 1, cx, cy, w * 0.48);
        glow.addColorStop(0, color);
        glow.addColorStop(1, 'rgba(11, 6, 32, 0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, w, h);

        // Dark 1.5px outline around elongated bolt (facing RIGHT +X for angle=0)
        const boltL = size * 1.35;
        const boltR = size * 0.42;
        g.fillStyle = color;
        g.strokeStyle = PALETTE.outline;
        g.lineWidth = 1.5;
        g.beginPath();
        g.ellipse(cx, cy, boltL / 2 + 1, boltR + 0.5, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();

        // Hot white core
        g.fillStyle = PALETTE.starWhite;
        g.beginPath();
        g.ellipse(cx + 1, cy, boltL * 0.32, boltR * 0.55, 0, 0, Math.PI * 2);
        g.fill();
    });
}

export function drawPlayerBullet(context, bullet) {
    const centerX = bullet.x + (bullet.shape === 'circle' ? bullet.radius : bullet.width / 2);
    const centerY = bullet.y + (bullet.shape === 'circle' ? bullet.radius : bullet.height / 2);
    const angle = (bullet.dx !== 0 || bullet.dy !== 0)
        ? Math.atan2(bullet.dy, bullet.dx)
        : -Math.PI / 2;
    const sprite = getPlayerBulletSprite(bullet.color, bullet.width || 8);
    drawSprite(context, sprite, centerX, centerY, angle);
}

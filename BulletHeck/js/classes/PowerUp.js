import { GameObject } from './GameObject.js';
import { gameCanvasWidth, gameCanvasHeight, playfieldScale } from '../constants.js';
import { drawPowerUpCapsule } from '../render/enemyArt.js';
import { BALANCE } from '../balance.js';
import { player, spawnPooledParticle } from '../game.js';
import { getActiveModCount } from '../systems/mods.js';

export class PowerUp extends GameObject {
    constructor(x, y, type = 'curtainShot') {
        const size = 20;
        super(x - size / 2, y - size / 2, size, size, 'white');
        this.type = type;
        this.animationTimer = 0;
        this.rainbowColors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'];
        this.healthColor = '#4ADE80';
        this.shieldColor = '#60A5FA';
        this.beamColor = '#06b6d4'; // Cyan
        this.speedY = BALANCE.pickups.fallSpeed;
        this.vx = 0;
        this.vy = 0;
        this.magnetized = false;
        this.pulseScale = 1;
    }

    /**
     * Forgiving collision check with `BALANCE.pickups.collectPadding` around the
     * player's hitbox so close passes reliably collect the capsule.
     */
    isCollectedBy(targetPlayer) {
        if (!this.active || !targetPlayer || !targetPlayer.active || targetPlayer.isExploding) {
            return false;
        }
        const pad = BALANCE.pickups.collectPadding ?? 0;
        return (
            this.x < targetPlayer.x + targetPlayer.width + pad &&
            this.x + this.width > targetPlayer.x - pad &&
            this.y < targetPlayer.y + targetPlayer.height + pad &&
            this.y + this.height > targetPlayer.y - pad
        );
    }

    update(targetPlayer = player) {
        this.animationTimer++;
        this.pulseScale = 1 + Math.sin(this.animationTimer * 0.1) * 0.2; // Pulse effect

        if (this.type === 'curtainShot') {
            this.color = this.rainbowColors[Math.floor((this.animationTimer / 10) % this.rainbowColors.length)];
        } else if (this.type === 'healthBoost') {
            this.color = this.healthColor;
        } else if (this.type === 'shield') {
            this.color = this.shieldColor;
        } else if (this.type === 'beamWeapon') {
            this.color = this.beamColor;
        }

        const magnetRadius = (BALANCE.pickups.magnetRadius ?? 80) * (1 + getActiveModCount('magnet_coil') * 0.6);
        let pulled = false;

        if (targetPlayer && targetPlayer.active && !targetPlayer.isExploding && magnetRadius > 0) {
            const cx = this.x + this.width / 2;
            const cy = this.y + this.height / 2;
            const px = targetPlayer.x + targetPlayer.width / 2;
            const py = targetPlayer.y + targetPlayer.height / 2;
            const dx = px - cx;
            const dy = py - cy;
            const dist = Math.hypot(dx, dy);

            if (dist < magnetRadius && dist > 0.001) {
                pulled = true;
                this.magnetized = true;
                const proximity = 1 - dist / magnetRadius; // 0 at edge, 1 at center
                const accel = (BALANCE.pickups.magnetPull ?? 0.55) * (0.75 + 1.5 * proximity);
                this.vx += (dx / dist) * accel;
                this.vy += (dy / dist) * accel;

                const maxSpd = BALANCE.pickups.magnetMaxSpeed ?? 6.5;
                const spd = Math.hypot(this.vx, this.vy);
                if (spd > maxSpd) {
                    this.vx = (this.vx / spd) * maxSpd;
                    this.vy = (this.vy / spd) * maxSpd;
                }

                // Subtle sparkle trail while being magnetized
                if (this.animationTimer % 3 === 0 && typeof spawnPooledParticle === 'function') {
                    spawnPooledParticle(
                        cx,
                        cy,
                        -this.vx * 0.18 + (Math.random() - 0.5) * 0.5,
                        -this.vy * 0.18 + (Math.random() - 0.5) * 0.5,
                        this.color,
                        2,
                        12
                    );
                }
            }
        }

        if (pulled) {
            this.x += this.vx;
            this.y += this.vy;
            this.vx *= 0.92;
            this.vy *= 0.92;
        } else {
            this.magnetized = false;
            this.vx *= 0.85;
            this.vy *= 0.85;
            const fallSpeed = BALANCE.pickups.fallSpeed ?? this.speedY;
            this.x += this.vx;
            this.y += fallSpeed * (playfieldScale ? playfieldScale.speedY : 1) + this.vy;
        }

        if (gameCanvasWidth > 0) {
            this.x = Math.max(0, Math.min(this.x, gameCanvasWidth - this.width));
        }

        if (this.y > gameCanvasHeight + this.height) {
            this.active = false;
        }
    }

    draw(context) {
        if (!this.active) return;
        // Blink during the last ~120px above the bottom edge when not magnetized
        const distFromBottom = gameCanvasHeight - (this.y + this.height);
        if (!this.magnetized && distFromBottom < 90 && Math.floor(this.animationTimer / 4) % 2 === 1) {
            context.save();
            context.globalAlpha = 0.45;
            drawPowerUpCapsule(context, this);
            context.restore();
            return;
        }
        drawPowerUpCapsule(context, this);
    }
}

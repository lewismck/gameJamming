// Graze & HECK BOMB System (Chaos Safety Valve)
//
// Mechanics:
//   - Graze: enemy bullets passing within ~18px of the player core without colliding
//     register a graze (once per bullet), awarding +50 score and charging the HECK meter.
//   - HECK Meter: 0 to 100%. Reaching 100% awards +1 HECK BOMB charge (max 3).
//   - HECK BOMB: Space key or on-screen deck button triggers a bomb:
//       * Clears all active enemy bullets into golden score sparks (+20 pts each)
//       * Deals 35 heavy damage to all enemies on screen
//       * Grants 90 frames (1.5s) of invulnerability
//       * Triggers screen flash, shockwave particles, and 'HECK BOMB!!' callout

import { PALETTE } from '../render/palette.js';
import { BALANCE } from '../balance.js';
import { emit } from '../events.js';
import { getActiveModCount } from './mods.js';

export const heckState = {
    meter: 0,           // 0 to 100
    bombs: 1,           // current bomb charges (starts at 1)
    totalGrazes: 0,     // grazes in current run
    grazePulseTimer: 0, // frame counter for player core visual flare
};

/**
 * Reset HECK meter and bomb charges for a new game run.
 */
export function resetHeckState(startingBombs = (BALANCE.bomb?.startingCharges ?? 1)) {
    heckState.meter = 0;
    heckState.bombs = Math.max(0, Math.floor(startingBombs));
    heckState.totalGrazes = 0;
    heckState.grazePulseTimer = 0;
    return heckState;
}

/**
 * Checks if an active enemy bullet grazes the player.
 * A graze occurs when the bullet is outside the lethal collision radius
 * but within (collisionRadius + grazeMargin).
 *
 * Each bullet can only be grazed once (tracked via bullet.hasGrazed).
 */
export function evaluateGraze(player, bullet, scoreMultiplier = 1) {
    if (!player || !player.active || player.isExploding) return false;
    if (!bullet || !bullet.active || bullet.hasGrazed) return false;

    const px = player.x + player.width / 2;
    const py = player.y + player.height / 2;
    const bx = bullet.x + bullet.width / 2;
    const by = bullet.y + bullet.height / 2;
    const dist = Math.hypot(px - bx, py - by);

    // Collision boundary: inner core hitbox (~35% of player size) + bullet radius
    const hitRadius = (player.width * 0.35) + (bullet.radius || (bullet.width / 2));
    const grazeMargin = BALANCE.graze?.radius ?? 18;
    const grazeOuterRadius = hitRadius + grazeMargin;

    if (dist > hitRadius && dist <= grazeOuterRadius) {
        bullet.hasGrazed = true;
        heckState.totalGrazes++;
        heckState.grazePulseTimer = 10;

        // Charge HECK meter
        const grazeBatteryBonus = 1 + getActiveModCount('graze_battery') * 0.5;
        const gain = (BALANCE.graze?.meterGain ?? 2.2) * grazeBatteryBonus;
        heckState.meter += gain;
        const maxMeter = BALANCE.graze?.meterMax ?? 100;
        const maxBombs = BALANCE.bomb?.maxCharges ?? 3;

        let bombEarned = false;
        if (heckState.meter >= maxMeter) {
            heckState.meter = Math.max(0, heckState.meter - maxMeter);
            if (heckState.bombs < maxBombs) {
                heckState.bombs++;
                bombEarned = true;
            }
        }

        const baseScore = BALANCE.graze?.score ?? 50;
        const awardedPoints = baseScore * Math.max(1, scoreMultiplier);

        emit('graze:triggered', {
            x: bx,
            y: by,
            points: awardedPoints,
            totalGrazes: heckState.totalGrazes,
            meter: heckState.meter,
            bombs: heckState.bombs,
            bombEarned,
        });

        if (bombEarned) {
            emit('bomb:earned', { bombs: heckState.bombs });
        }

        return true;
    }

    return false;
}

/**
 * Triggers the HECK BOMB if at least one charge is available.
 * Returns an execution summary { success, clearedCount, bonusScore }.
 */
export function triggerHeckBomb({ player, enemies = [], enemyBullets = [], scoreMultiplier = 1, spawnParticle, createHitFx } = {}) {
    if (!player || !player.active || player.isExploding) {
        return { success: false, reason: 'player_inactive' };
    }
    if (heckState.bombs <= 0) {
        return { success: false, reason: 'no_bombs' };
    }

    heckState.bombs--;

    // 1. Invulnerability window (1.5 seconds at 60fps)
    const iframes = BALANCE.bomb?.iframes ?? 90;
    player.invincibilityTimer = Math.max(player.invincibilityTimer || 0, iframes);

    // 2. Clear all active enemy bullets and convert to golden score sparks
    let clearedCount = 0;
    for (let i = 0; i < enemyBullets.length; i++) {
        const b = enemyBullets[i];
        if (b && b.active) {
            b.active = false;
            clearedCount++;
            if (typeof spawnParticle === 'function') {
                const bx = b.x + b.width / 2;
                const by = b.y + b.height / 2;
                for (let p = 0; p < 3; p++) {
                    spawnParticle(
                        bx, by,
                        (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4,
                        PALETTE.solarGold, 3, 25
                    );
                }
            }
        }
    }
    enemyBullets.length = 0;

    const clearScorePerBullet = BALANCE.bomb?.bulletClearScore ?? 20;
    const bonusScore = clearedCount * clearScorePerBullet * Math.max(1, scoreMultiplier);

    // 3. Heavy damage to all active enemies on screen
    const damage = BALANCE.bomb?.damage ?? 35;
    for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (e && e.active) {
            e.takeDamage(damage);
            if (typeof createHitFx === 'function') {
                createHitFx(e.x + e.width / 2, e.y + e.height / 2, PALETTE.hotPink);
            }
        }
    }

    emit('bomb:activated', {
        x: player.x + player.width / 2,
        y: player.y + player.height / 2,
        bombsRemaining: heckState.bombs,
        clearedCount,
        bonusScore,
    });

    return {
        success: true,
        clearedCount,
        bonusScore,
        bombsRemaining: heckState.bombs,
    };
}

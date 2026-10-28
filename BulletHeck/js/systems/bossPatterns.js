// Boss Pattern Library & 3 HP Phase Management
// Each named boss features:
//   - 3 HP phases: Phase 1 (100%–66%), Phase 2 (66%–33%), Phase 3 (33%–0% Rage)
//   - Phase transition pauses, visual flashes, and rage speed/cadence boost
//   - Unique signature attack kits per boss identity
//   - Guaranteed dodgeable gaps on wall/ring patterns
//   - Soft bullet cap compliance

import { Bullet } from '../classes/Bullet.js';
import { BOSS_NAMES, PALETTE } from '../render/palette.js';
import { BALANCE } from '../balance.js';
import { canEnemyFire, pacingState } from './pacingDirector.js';
import { enemyBullets, enemies, spawnEnemyFromSpec } from '../game.js';
import { emit } from '../events.js';

export function getBossNameForIndex(index = 0) {
    const safeIdx = Math.max(0, Math.floor(Number(index) || 0));
    return BOSS_NAMES[safeIdx % BOSS_NAMES.length];
}

/**
 * Maps a boss name to its corresponding sprite hull variant (0, 1, or 2).
 */
export function getBossVariantForName(name) {
    switch (name) {
        case 'RIDLEE':
            return 0; // Bio-Queen carapace
        case 'WAYLAND-UTANI':
            return 1; // Chrome War-Rig Turret
        case 'HYDROGEN SONATA':
            return 2; // Faceted AI Core
        case 'GUNBOAT DIPLOMAT':
            return 1; // Heavy dreadnought
        case 'VOIGHT-KAMPFF':
            return 1; // Interrogator eye turret
        case 'WINTERMUTE-X':
            return 2; // Glitched AI Core
        default:
            return 0;
    }
}

/**
 * Initialize boss phase, AI, and signature pattern timers.
 */
export function initBossState(boss, bossIndex = 0) {
    if (!boss) return;
    boss.bossIndex = bossIndex;
    boss.bossName = getBossNameForIndex(bossIndex);
    boss.bossVariant = getBossVariantForName(boss.bossName);
    boss.bossPhase = 1;
    boss.phaseTransitionTimer = 0;
    boss.loop = Math.floor(bossIndex / BOSS_NAMES.length);

    // AI & Pattern timers
    boss.patternTimer = 45;       // brief entrance grace period before firing
    boss.subTimer = 0;
    boss.patternStep = 0;
    boss.patternMemory = {};

    // Specific telegraph states
    boss.swoopState = 'none';     // 'none' | 'telegraph' | 'dive' | 'return'
    boss.swoopTimer = 0;
    boss.swoopStartY = boss.y;
    boss.laserAimTimer = 0;
    boss.laserAimMax = 36;
    boss.laserTargetX = boss.x;
    boss.laserTargetY = boss.y + 400;
}

/**
 * Check if boss health has crossed the 66% or 33% phase thresholds.
 */
export function checkBossPhaseTransition(boss) {
    if (!boss || boss.type !== 'boss' || boss.health <= 0) return;
    const maxHp = boss.maxHealth || 1;
    const ratio = boss.health / maxHp;
    const p2Thresh = BALANCE.boss?.phase2HpThreshold ?? 0.66;
    const p3Thresh = BALANCE.boss?.phase3HpThreshold ?? 0.33;

    if (ratio <= p3Thresh && boss.bossPhase < 3) {
        boss.bossPhase = 3;
        boss.phaseTransitionTimer = BALANCE.boss?.phaseTransitionFrames ?? 45;
        boss.patternTimer = 30; // reset cadence into rage
        emit('boss:phase', { boss, phase: 3, name: boss.bossName });
    } else if (ratio <= p2Thresh && boss.bossPhase < 2) {
        boss.bossPhase = 2;
        boss.phaseTransitionTimer = BALANCE.boss?.phaseTransitionFrames ?? 45;
        boss.patternTimer = 30;
        emit('boss:phase', { boss, phase: 2, name: boss.bossName });
    }
}

/**
 * Main per-frame update for boss motion and attack countdowns.
 */
export function updateBoss(boss, player, canvasWidth = 400, canvasHeight = 600, deltaScale = 1) {
    if (!boss || !boss.active) return;
    boss.subTimer++;

    // 1. Entrance descent: enter from top until reaching battle patrol height
    const targetPatrolY = canvasHeight * 0.14;
    if (boss.y < targetPatrolY && boss.swoopState === 'none') {
        boss.y += Math.max(0.8, boss.speedY * 1.6) * deltaScale;
        return;
    }

    // 2. Phase transition pause: boss pulses, invincible, hitstop feel
    if (boss.phaseTransitionTimer > 0) {
        boss.phaseTransitionTimer--;
        boss.hitFlashTimer = Math.max(boss.hitFlashTimer, 3);
        // Small violent shake during phase change
        boss.x += (Math.random() - 0.5) * 2;
        boss.x = Math.max(8, Math.min(canvasWidth - boss.width - 8, boss.x));
        return;
    }

    // Phase multipliers
    const isRage = boss.bossPhase === 3;
    const rageSpeedMult = isRage ? (BALANCE.boss?.rageSpeedScale ?? 1.35) : 1.0;
    const loopSpeedMult = 1 + Math.min(BALANCE.boss?.loopMaxBonus ?? 0.25, (boss.loop || 0) * (BALANCE.boss?.loopSpeedBonus ?? 0.08));
    const effectiveSpeedMult = rageSpeedMult * loopSpeedMult * deltaScale;

    // 3. Movement AI tailored to boss identity
    updateBossMovement(boss, player, canvasWidth, canvasHeight, effectiveSpeedMult);

    // 4. Attack pattern timer
    boss.patternTimer -= deltaScale;
    if (boss.patternTimer <= 0) {
        executeBossPattern(boss, player, canvasWidth, canvasHeight);
    }
}

/**
 * Boss movement styles.
 */
function updateBossMovement(boss, player, canvasWidth, canvasHeight, speedMult) {
    const name = boss.bossName || 'RIDLEE';

    if (name === 'RIDLEE') {
        // Ridlee: fast lateral sway with occasional swoop dive in phase 2/3
        if (boss.swoopState === 'dive') {
            boss.y += 4.5 * speedMult;
            boss.x += boss.speedX * 0.5 * speedMult;
            if (boss.y >= canvasHeight * 0.44) {
                boss.swoopState = 'return';
                // Fire flank burst at deepest point of swoop
                fireRidleeFlankBurst(boss);
            }
        } else if (boss.swoopState === 'return') {
            boss.y -= 3.2 * speedMult;
            boss.x += boss.speedX * 0.8 * speedMult;
            if (boss.y <= canvasHeight * 0.14) {
                boss.y = canvasHeight * 0.14;
                boss.swoopState = 'none';
            }
        } else if (boss.swoopState === 'telegraph') {
            boss.swoopTimer--;
            boss.x += (Math.random() - 0.5) * 1.5;
            if (boss.swoopTimer <= 0) {
                boss.swoopState = 'dive';
            }
        } else {
            // Normal horizontal patrol
            boss.x += boss.speedX * 1.5 * speedMult;
            if (boss.x < 12 || boss.x + boss.width > canvasWidth - 12) {
                boss.speedX *= -1;
                boss.x = Math.max(12, Math.min(canvasWidth - boss.width - 12, boss.x));
            }
            boss.y = (canvasHeight * 0.14) + Math.sin(boss.subTimer * 0.04) * 8;
        }
    } else if (name === 'WAYLAND-UTANI') {
        // Heavy turret: slow horizontal patrol, stops periodically to lock in
        const isStationary = (boss.subTimer % 180) < 50;
        if (!isStationary) {
            boss.x += boss.speedX * 0.9 * speedMult;
            if (boss.x < 16 || boss.x + boss.width > canvasWidth - 16) {
                boss.speedX *= -1;
                boss.x = Math.max(16, Math.min(canvasWidth - boss.width - 16, boss.x));
            }
        }
        boss.y = (canvasHeight * 0.13) + Math.sin(boss.subTimer * 0.02) * 5;
    } else if (name === 'HYDROGEN SONATA') {
        // AI Core: gentle figure-8 floating motion
        const t = boss.subTimer * 0.025;
        const centerX = canvasWidth / 2 - boss.width / 2;
        const targetX = centerX + Math.sin(t) * (canvasWidth * 0.32);
        const targetY = (canvasHeight * 0.15) + Math.sin(t * 2) * 16;
        boss.x += (targetX - boss.x) * 0.05 * speedMult;
        boss.y += (targetY - boss.y) * 0.05 * speedMult;
    } else if (name === 'GUNBOAT DIPLOMAT') {
        // Heavy Cruiser: steady, wide horizontal sweeps
        boss.x += boss.speedX * 1.1 * speedMult;
        if (boss.x < 10 || boss.x + boss.width > canvasWidth - 10) {
            boss.speedX *= -1;
            boss.x = Math.max(10, Math.min(canvasWidth - boss.width - 10, boss.x));
        }
        boss.y = (canvasHeight * 0.12) + Math.cos(boss.subTimer * 0.03) * 6;
    } else if (name === 'VOIGHT-KAMPFF') {
        // Interrogator: slow drift, tracks player with eye
        boss.x += boss.speedX * 0.8 * speedMult;
        if (boss.x < 24 || boss.x + boss.width > canvasWidth - 24) {
            boss.speedX *= -1;
            boss.x = Math.max(24, Math.min(canvasWidth - boss.width - 24, boss.x));
        }
        boss.y = (canvasHeight * 0.14) + Math.sin(boss.subTimer * 0.035) * 10;
        // Laser tracking
        if (boss.laserAimTimer > 0) {
            if (boss.laserAimTimer > 10 && player && player.active) {
                boss.laserTargetX = player.x + player.width / 2;
                boss.laserTargetY = player.y + player.height / 2;
            }
            boss.laserAimTimer--;
            if (boss.laserAimTimer === 0) {
                fireVoightLaserBeam(boss);
            }
        }
    } else if (name === 'WINTERMUTE-X') {
        // Glitched AI: intermittent micro-teleports / glitches
        if (boss.subTimer % 110 === 0 && Math.random() < 0.6) {
            const jump = (Math.random() - 0.5) * 80;
            boss.x = Math.max(20, Math.min(canvasWidth - boss.width - 20, boss.x + jump));
            boss.hitFlashTimer = 4;
        } else {
            boss.x += boss.speedX * 1.2 * speedMult;
            if (boss.x < 20 || boss.x + boss.width > canvasWidth - 20) {
                boss.speedX *= -1;
                boss.x = Math.max(20, Math.min(canvasWidth - boss.width - 20, boss.x));
            }
        }
        boss.y = (canvasHeight * 0.14) + Math.sin(boss.subTimer * 0.05) * 12;
    }
}

/**
 * Dispatcher: executes boss-specific attack pattern based on current HP phase.
 */
export function executeBossPattern(boss, player, canvasWidth, canvasHeight) {
    const name = boss.bossName || 'RIDLEE';
    const phase = boss.bossPhase || 1;
    const isRage = phase === 3;
    const rageIntervalMult = isRage ? (BALANCE.boss?.rageShootIntervalMultiplier ?? 0.78) : 1.0;
    const loopIntervalMult = Math.max(0.75, 1 - (boss.loop || 0) * 0.05);
    const intervalScale = rageIntervalMult * loopIntervalMult;

    let baseInterval = 80;

    switch (name) {
        case 'RIDLEE':
            baseInterval = patternRidlee(boss, player, canvasWidth, canvasHeight, phase);
            break;
        case 'WAYLAND-UTANI':
            baseInterval = patternWayland(boss, player, canvasWidth, canvasHeight, phase);
            break;
        case 'HYDROGEN SONATA':
            baseInterval = patternSonata(boss, player, canvasWidth, canvasHeight, phase);
            break;
        case 'GUNBOAT DIPLOMAT':
            baseInterval = patternGunboat(boss, player, canvasWidth, canvasHeight, phase);
            break;
        case 'VOIGHT-KAMPFF':
            baseInterval = patternVoight(boss, player, canvasWidth, canvasHeight, phase);
            break;
        case 'WINTERMUTE-X':
            baseInterval = patternWintermute(boss, player, canvasWidth, canvasHeight, phase);
            break;
        default:
            baseInterval = patternRidlee(boss, player, canvasWidth, canvasHeight, phase);
            break;
    }

    boss.patternTimer = Math.max(25, Math.round(baseInterval * intervalScale));
}

// -------------------------------------------------------------
// BOSS 1: RIDLEE (Aimed Fans -> Swoop Dive -> Tail-Whip Arc)
// -------------------------------------------------------------
function patternRidlee(boss, player, canvasWidth, canvasHeight, phase) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;
    const px = player && player.active ? (player.x + player.width / 2) : cx;
    const py = player && player.active ? (player.y + player.height / 2) : (canvasHeight * 0.85);
    const baseAng = Math.atan2(py - cy, px - cx);

    if (phase === 1) {
        // Aimed Fans: 5-bullet fan centered on player
        const fanOffsets = [-0.32, -0.16, 0, 0.16, 0.32];
        if (canEnemyFire(enemyBullets.length, fanOffsets.length, pacingState.intensity)) {
            for (const offset of fanOffsets) {
                const ang = baseAng + offset;
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(ang), Math.sin(ang),
                    false, '#FF2E97', 12, 3.4, 'rect'
                ));
            }
        }
        return 85;
    } else if (phase === 2) {
        // Swoop Dive trigger or return fan
        if (boss.swoopState === 'none' && Math.random() < 0.65) {
            boss.swoopState = 'telegraph';
            boss.swoopTimer = 26;
            return 90;
        } else {
            // 7-bullet fan
            const fanOffsets = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42];
            if (canEnemyFire(enemyBullets.length, fanOffsets.length, pacingState.intensity)) {
                for (const offset of fanOffsets) {
                    const ang = baseAng + offset;
                    enemyBullets.push(new Bullet(
                        cx - 5, cy - 5,
                        Math.cos(ang), Math.sin(ang),
                        false, '#FF2E97', 11, 3.6, 'rect'
                    ));
                }
            }
            return 75;
        }
    } else {
        // Phase 3 Rage: Tail-Whip Arc + aimed stinger
        const count = 7;
        const startOffset = -0.52;
        const sweepSpan = 1.04;
        if (canEnemyFire(enemyBullets.length, count + 1, pacingState.intensity)) {
            // Emitted with staggered delay to create curved whipping wave
            for (let i = 0; i < count; i++) {
                const ang = baseAng + startOffset + (sweepSpan * (i / (count - 1)));
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(ang), Math.sin(ang),
                    false, '#FF8A3D', 11, 3.8, 'rect',
                    { delay: i * 3 }
                ));
            }
            // Direct central needle
            enemyBullets.push(new Bullet(
                cx - 6, cy - 6,
                Math.cos(baseAng), Math.sin(baseAng),
                false, '#FF2E97', 14, 5.2, 'circle'
            ));
        }
        return 65;
    }
}

function fireRidleeFlankBurst(boss) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;
    const offsets = [-0.6, -0.3, 0.3, 0.6];
    if (!canEnemyFire(enemyBullets.length, offsets.length, pacingState.intensity)) return;
    for (const off of offsets) {
        const ang = Math.PI / 2 + off;
        enemyBullets.push(new Bullet(
            cx - 5, cy - 5,
            Math.cos(ang), Math.sin(ang),
            false, '#FF2E97', 10, 3.5, 'rect'
        ));
    }
}

// -------------------------------------------------------------
// BOSS 2: WAYLAND-UTANI (Acid Rain Columns -> Minions -> Spore Rings)
// -------------------------------------------------------------
function patternWayland(boss, player, canvasWidth, canvasHeight, phase) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;

    if (phase === 1) {
        // Acid Rain Columns: divide playfield into 6 lanes, drop in 3 or 4 lanes, leaving 2-3 guaranteed safe lanes
        const totalLanes = 6;
        const laneW = canvasWidth / totalLanes;
        // Guaranteed safe gap: pick 2 random safe lanes
        const safeLaneA = Math.floor(Math.random() * totalLanes);
        const safeLaneB = (safeLaneA + 1 + Math.floor(Math.random() * (totalLanes - 2))) % totalLanes;

        for (let l = 0; l < totalLanes; l++) {
            if (l === safeLaneA || l === safeLaneB) continue; // Safe open corridor!
            if (!canEnemyFire(enemyBullets.length, 1, pacingState.intensity)) break;
            const dropX = l * laneW + laneW / 2;
            enemyBullets.push(new Bullet(
                dropX - 5, Math.min(cy, 120),
                0, 1, false, '#7CFF4F', 11, 2.7, 'circle'
            ));
        }
        return 70;
    } else if (phase === 2) {
        // Phase 2: Spawns hugger minions (if under minion cap) + alternating mortar flak
        if (boss.subTimer % 180 < 40 && enemies.length < 4) {
            spawnEnemyFromSpec({
                type: 'default',
                shape: 'triangle',
                behavior: 'diver',
                count: 1,
                isMinion: true,
            });
        }
        // Heavy mortar shell that drifts toward player
        const px = player && player.active ? (player.x + player.width / 2) : cx;
        const py = player && player.active ? (player.y + player.height / 2) : (canvasHeight * 0.85);
        const ang = Math.atan2(py - cy, px - cx);
        if (canEnemyFire(enemyBullets.length, 2, pacingState.intensity)) {
            [-0.15, 0.15].forEach(off => {
                const a = ang + off;
                enemyBullets.push(new Bullet(
                    cx - 8, cy - 8,
                    Math.cos(a), Math.sin(a),
                    false, '#FACC15', 16, 2.4, 'circle'
                ));
            });
        }
        return 75;
    } else {
        // Phase 3 Rage: Concentric Spore Rings with 2 guaranteed safe angular gaps
        const bulletsInRing = 14;
        const safeGapAngle1 = (boss.subTimer * 0.08) % (Math.PI * 2);
        const safeGapAngle2 = (safeGapAngle1 + Math.PI) % (Math.PI * 2);
        const safeMargin = 0.35; // ~20 degrees gap each

        for (let i = 0; i < bulletsInRing; i++) {
            if (!canEnemyFire(enemyBullets.length, 1, pacingState.intensity)) break;
            const a = (i / bulletsInRing) * (Math.PI * 2);
            // Check safe angular corridors
            if (Math.abs(a - safeGapAngle1) < safeMargin || Math.abs(a - safeGapAngle2) < safeMargin) {
                continue; // Guaranteed dodge gap!
            }
            enemyBullets.push(new Bullet(
                cx - 5, cy - 5,
                Math.cos(a), Math.sin(a),
                false, '#7CFF4F', 11, 3.2, 'circle'
            ));
        }
        return 58;
    }
}

// -------------------------------------------------------------
// BOSS 3: HYDROGEN SONATA (Flower Spirals -> Counter Arms -> Crescendo)
// -------------------------------------------------------------
function patternSonata(boss, player, canvasWidth, canvasHeight, phase) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;

    if (!boss.patternMemory.spiralAng) boss.patternMemory.spiralAng = 0;

    if (phase === 1) {
        // 4-arm rotating pinwheel flower
        const arms = 4;
        const angStep = (Math.PI * 2) / arms;
        boss.patternMemory.spiralAng += 0.14;
        if (canEnemyFire(enemyBullets.length, arms, pacingState.intensity)) {
            for (let i = 0; i < arms; i++) {
                const a = boss.patternMemory.spiralAng + i * angStep;
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(a), Math.sin(a),
                    false, '#22F0FF', 10, 2.8, 'rect',
                    { curve: 0.007 }
                ));
            }
        }
        return 22;
    } else if (phase === 2) {
        // Double counter-rotating spiral arms
        boss.patternMemory.spiralAng += 0.16;
        const arms = 3;
        const step = (Math.PI * 2) / arms;
        if (canEnemyFire(enemyBullets.length, arms * 2, pacingState.intensity)) {
            // Clockwise arm
            for (let i = 0; i < arms; i++) {
                const a = boss.patternMemory.spiralAng + i * step;
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(a), Math.sin(a),
                    false, '#22F0FF', 10, 3.0, 'rect',
                    { curve: 0.008 }
                ));
            }
            // Counter-clockwise arm
            for (let i = 0; i < arms; i++) {
                const a = -boss.patternMemory.spiralAng + i * step;
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(a), Math.sin(a),
                    false, '#FF2E97', 10, 3.0, 'rect',
                    { curve: -0.008 }
                ));
            }
        }
        return 26;
    } else {
        // Phase 3 Rage: Crescendo Bloom (radial flower with freeze-and-accelerate)
        boss.patternStep = (boss.patternStep || 0) + 1;
        if (boss.patternStep % 3 === 0) {
            // Blooming ring: spawns, hovers, then explodes outward
            const petals = 12;
            const step = (Math.PI * 2) / petals;
            const rot = (boss.subTimer * 0.05);
            if (canEnemyFire(enemyBullets.length, petals, pacingState.intensity)) {
                for (let i = 0; i < petals; i++) {
                    const a = rot + i * step;
                    enemyBullets.push(new Bullet(
                        cx - 5, cy - 5,
                        Math.cos(a), Math.sin(a),
                        false, '#FFE45E', 12, 0.6, 'circle',
                        { delay: 18, accel: 0.10, maxSpeed: 4.8 }
                    ));
                }
            }
            return 45;
        } else {
            // Aimed tri-beam between blooms
            const px = player && player.active ? (player.x + player.width / 2) : cx;
            const py = player && player.active ? (player.y + player.height / 2) : (canvasHeight * 0.85);
            const baseAng = Math.atan2(py - cy, px - cx);
            if (canEnemyFire(enemyBullets.length, 3, pacingState.intensity)) {
                [-0.14, 0, 0.14].forEach(off => {
                    const a = baseAng + off;
                    enemyBullets.push(new Bullet(
                        cx - 5, cy - 5,
                        Math.cos(a), Math.sin(a),
                        false, '#22F0FF', 11, 4.4, 'rect'
                    ));
                });
            }
            return 32;
        }
    }
}

// -------------------------------------------------------------
// BOSS 4: GUNBOAT DIPLOMAT (Wall Volleys -> Broadside -> Missiles)
// -------------------------------------------------------------
function patternGunboat(boss, player, canvasWidth, canvasHeight, phase) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;

    if (phase === 1) {
        // Wall volleys with guaranteed safe gap
        const slots = 8;
        const slotW = (canvasWidth - 40) / slots;
        const safeGapWidth = BALANCE.boss?.safeGapWidth ?? 64;
        // Select a gap center with ample clearance
        const gapCenterX = 60 + Math.random() * (canvasWidth - 120);

        for (let i = 0; i < slots; i++) {
            const bx = 20 + i * slotW + slotW / 2;
            if (Math.abs(bx - gapCenterX) < safeGapWidth / 2) {
                continue; // Guaranteed safe dodging gap!
            }
            if (!canEnemyFire(enemyBullets.length, 1, pacingState.intensity)) break;
            enemyBullets.push(new Bullet(
                bx - 6, cy + 20,
                0, 1, false, '#F87171', 12, 2.6, 'rect'
            ));
        }
        return 88;
    } else if (phase === 2) {
        // Broadside Sweeps: alternate left and right heavy salvoes
        boss.patternStep = (boss.patternStep || 0) + 1;
        const isLeft = boss.patternStep % 2 === 0;
        const count = 5;
        const startAng = isLeft ? Math.PI * 0.45 : Math.PI * 0.15;
        const endAng = isLeft ? Math.PI * 0.85 : Math.PI * 0.55;

        if (canEnemyFire(enemyBullets.length, count, pacingState.intensity)) {
            for (let i = 0; i < count; i++) {
                const a = startAng + ((endAng - startAng) * (i / (count - 1)));
                enemyBullets.push(new Bullet(
                    cx - 6, cy + 10,
                    Math.cos(a), Math.sin(a),
                    false, '#FF8A3D', 13, 3.2, 'circle'
                ));
            }
        }
        return 65;
    } else {
        // Phase 3 Rage: Accelerating Torpedo Salvo + defensive flak
        const px = player && player.active ? (player.x + player.width / 2) : cx;
        const py = player && player.active ? (player.y + player.height / 2) : (canvasHeight * 0.85);
        const ang = Math.atan2(py - cy, px - cx);

        if (canEnemyFire(enemyBullets.length, 4, pacingState.intensity)) {
            // 2 accelerating missiles from left & right pods
            [-28, 28].forEach(podOff => {
                enemyBullets.push(new Bullet(
                    cx + podOff - 8, cy + 10,
                    Math.cos(ang), Math.sin(ang),
                    false, '#FF3355', 16, 1.2, 'circle',
                    { accel: 0.12, maxSpeed: 5.6 }
                ));
            });
            // 2 flank warning shards
            [-0.32, 0.32].forEach(off => {
                const a = ang + off;
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(a), Math.sin(a),
                    false, '#FACC15', 10, 3.8, 'rect'
                ));
            });
        }
        return 60;
    }
}

// -------------------------------------------------------------
// BOSS 5: VOIGHT-KAMPFF (Laser Beam Snipes -> Tracking -> Question Grid)
// -------------------------------------------------------------
function patternVoight(boss, player, canvasWidth, canvasHeight, phase) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;

    if (phase === 1) {
        // Telegraphed precision laser beam
        boss.laserAimTimer = boss.laserAimMax || 36;
        if (player && player.active) {
            boss.laserTargetX = player.x + player.width / 2;
            boss.laserTargetY = player.y + player.height / 2;
        }
        return 95;
    } else if (phase === 2) {
        // Eye-Tracking 3-Round Burst
        const px = player && player.active ? (player.x + player.width / 2) : cx;
        const py = player && player.active ? (player.y + player.height / 2) : (canvasHeight * 0.85);
        const ang = Math.atan2(py - cy, px - cx);
        if (canEnemyFire(enemyBullets.length, 3, pacingState.intensity)) {
            for (let i = 0; i < 3; i++) {
                enemyBullets.push(new Bullet(
                    cx - 6, cy - 6,
                    Math.cos(ang), Math.sin(ang),
                    false, '#22F0FF', 12, 4.5, 'rect',
                    { delay: i * 7 }
                ));
            }
        }
        return 58;
    } else {
        // Phase 3 Rage: Question Grid (intersecting vertical drops & horizontal scans)
        const cols = 4;
        const colW = canvasWidth / cols;
        const safeCol = Math.floor(Math.random() * cols);

        if (canEnemyFire(enemyBullets.length, cols + 2, pacingState.intensity)) {
            // Vertical drop columns with a safe corridor
            for (let c = 0; c < cols; c++) {
                if (c === safeCol) continue; // Safe column
                const x = c * colW + colW / 2;
                enemyBullets.push(new Bullet(
                    x - 6, cy + 20,
                    0, 1, false, '#FF2E97', 12, 3.4, 'rect'
                ));
            }
            // Crossfire sweeps from left & right flanks
            const sweepY = Math.min(canvasHeight * 0.65, cy + 140);
            enemyBullets.push(new Bullet(
                10, sweepY,
                1, 0.2, false, '#22F0FF', 11, 3.0, 'rect'
            ));
            enemyBullets.push(new Bullet(
                canvasWidth - 10, sweepY,
                -1, 0.2, false, '#22F0FF', 11, 3.0, 'rect'
            ));
        }
        return 52;
    }
}

function fireVoightLaserBeam(boss) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;
    const ang = Math.atan2(boss.laserTargetY - cy, boss.laserTargetX - cx);
    const count = 4;
    if (!canEnemyFire(enemyBullets.length, count, pacingState.intensity)) return;
    for (let i = 0; i < count; i++) {
        enemyBullets.push(new Bullet(
            cx - 6, cy - 6,
            Math.cos(ang), Math.sin(ang),
            false, '#FF3355', 13, 6.2, 'circle',
            { delay: i * 4 }
        ));
    }
}

// -------------------------------------------------------------
// BOSS 6: WINTERMUTE-X (Freeze & Retarget Glitch -> Mirror -> Finale)
// -------------------------------------------------------------
function patternWintermute(boss, player, canvasWidth, canvasHeight, phase) {
    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;

    if (phase === 1) {
        // Glitch Bullets: burst outward, decelerate to 0, freeze in space, then retarget player
        const count = 6;
        const step = (Math.PI * 2) / count;
        if (canEnemyFire(enemyBullets.length, count, pacingState.intensity)) {
            for (let i = 0; i < count; i++) {
                const a = i * step + (Math.random() - 0.5) * 0.2;
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(a), Math.sin(a),
                    false, i % 2 === 0 ? '#22F0FF' : '#FF2E97', 11, 3.6, 'rect',
                    {
                        accel: -0.16,
                        minSpeed: 0,
                        retargetAt: 34,
                        retargetTarget: player,
                        retargetSpeed: 4.8
                    }
                ));
            }
        }
        return 92;
    } else if (phase === 2) {
        // Mirror Illusion: Boss and symmetrical decoy fire pincer volleys inward
        const mirrorX = canvasWidth - boss.x - boss.width;
        const px = player && player.active ? (player.x + player.width / 2) : cx;
        const py = player && player.active ? (player.y + player.height / 2) : (canvasHeight * 0.85);

        const realAng = Math.atan2(py - cy, px - cx);
        const mirrorAng = Math.atan2(py - cy, px - (mirrorX + boss.width / 2));

        if (canEnemyFire(enemyBullets.length, 4, pacingState.intensity)) {
            // Real boss shot
            [-0.14, 0.14].forEach(off => {
                const a = realAng + off;
                enemyBullets.push(new Bullet(
                    cx - 5, cy - 5,
                    Math.cos(a), Math.sin(a),
                    false, '#22F0FF', 11, 3.8, 'rect'
                ));
            });
            // Holographic mirror shot
            [-0.14, 0.14].forEach(off => {
                const a = mirrorAng + off;
                enemyBullets.push(new Bullet(
                    mirrorX + boss.width / 2 - 5, cy - 5,
                    Math.cos(a), Math.sin(a),
                    false, '#FF2E97', 11, 3.8, 'rect'
                ));
            });
        }
        return 68;
    } else {
        // Phase 3 Rage: Mixed Finale (Glitch retargeting seeds + spinning cyber spiral)
        boss.patternStep = (boss.patternStep || 0) + 1;
        if (boss.patternStep % 2 === 0) {
            // Glitch seed burst
            const count = 5;
            if (canEnemyFire(enemyBullets.length, count, pacingState.intensity)) {
                for (let i = 0; i < count; i++) {
                    const a = (i / count) * (Math.PI * 2);
                    enemyBullets.push(new Bullet(
                        cx - 5, cy - 5,
                        Math.cos(a), Math.sin(a),
                        false, '#FFE45E', 12, 3.2, 'circle',
                        {
                            accel: -0.14,
                            minSpeed: 0,
                            retargetAt: 30,
                            retargetTarget: player,
                            retargetSpeed: 5.0
                        }
                    ));
                }
            }
        } else {
            // 4-way rotating pulsar
            const count = 4;
            const rot = boss.subTimer * 0.12;
            if (canEnemyFire(enemyBullets.length, count, pacingState.intensity)) {
                for (let i = 0; i < count; i++) {
                    const a = rot + (i * Math.PI) / 2;
                    enemyBullets.push(new Bullet(
                        cx - 5, cy - 5,
                        Math.cos(a), Math.sin(a),
                        false, '#22F0FF', 10, 3.5, 'rect',
                        { curve: 0.006 }
                    ));
                }
            }
        }
        return 48;
    }
}

/**
 * Renders in-game telegraph overlays for boss attacks:
 *   - Voight-Kampff laser aim beam
 *   - Wintermute mirror ghost clone
 *   - Phase transition energy corona
 */
export function drawBossTelegraphs(ctx, boss, player, canvasWidth = 400) {
    if (!ctx || !boss || !boss.active || boss.type !== 'boss') return;

    const cx = boss.x + boss.width / 2;
    const cy = boss.y + boss.height / 2;

    // 1. Phase transition corona
    if (boss.phaseTransitionTimer > 0) {
        ctx.save();
        ctx.strokeStyle = PALETTE.starWhite;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        const pulseR = Math.max(0, (boss.width / 2 + 16) + (Math.sin(boss.phaseTransitionTimer * 0.4) * 8));
        ctx.arc(cx, cy, pulseR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // 2. Voight-Kampff laser aim beam
    if (boss.bossName === 'VOIGHT-KAMPFF' && boss.laserAimTimer > 0) {
        ctx.save();
        const alpha = Math.min(1, (boss.laserAimMax - boss.laserAimTimer) / 18);
        ctx.strokeStyle = `rgba(255, 46, 151, ${alpha})`;
        ctx.lineWidth = boss.laserAimTimer <= 10 ? 3 : 1.5;
        if (boss.laserAimTimer > 10) {
            ctx.setLineDash([6, 6]);
        }
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(boss.laserTargetX, boss.laserTargetY);
        ctx.stroke();

        // Target reticle
        ctx.strokeStyle = PALETTE.dangerRed;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(boss.laserTargetX, boss.laserTargetY, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // 3. Wintermute-X mirror decoy silhouette
    if (boss.bossName === 'WINTERMUTE-X' && boss.bossPhase >= 2) {
        const mirrorX = canvasWidth - boss.x - boss.width;
        ctx.save();
        ctx.globalAlpha = 0.45 + Math.sin(boss.subTimer * 0.1) * 0.15;
        ctx.strokeStyle = PALETTE.electricCyan;
        ctx.lineWidth = 2;
        ctx.strokeRect(mirrorX, boss.y, boss.width, boss.height);
        ctx.restore();
    }
}

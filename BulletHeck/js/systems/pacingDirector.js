// Pacing Director (Step 3)
// Replaces linear `increaseDifficulty()` and fixed-frame boss timers with:
//   - 75s Sectors with sawtooth waves (10s push -> 4s lull), 2s boss warning, boss fight, and 6s breather
//   - Smooth intensity curve: sectorBase(n) + rampWithinSector(t) + waveOscillation(t) + adaptive
//   - Adaptive intensity modifier in [-0.12, +0.10] (eases off on hits / at 1 HP; pushes after 30s untouched)
//   - Threat budget spender (Cubert 1, Squiddo 1, Saucy 2, Wormo 2, Bruiser 4)
//   - Soft cap on on-screen enemy bullets (110..260 scaled by intensity)

import { BALANCE } from '../balance.js';
import { on, emit } from '../events.js';

export const ENEMY_THREAT_COSTS = {
    cubert: { cost: 1, type: 'default', shape: 'square', behavior: 'default' },
    squiddo: { cost: 1, type: 'default', shape: 'triangle', behavior: 'diver' },
    saucy: { cost: 2, type: 'default', shape: 'oblongRectangle', behavior: 'sniper' },
    wormo: { cost: 2, type: 'default', shape: 'oblongRectangle', horizontal: true, behavior: 'minelayer' },
    bruiser: { cost: 4, type: 'heavy', shape: 'square', behavior: 'tank' },
};

export const pacingState = {
    sector: 1,                 // 1-based sector number
    phase: 'waves',            // 'waves' | 'warning' | 'boss' | 'breather'
    sectorFrame: 0,            // frames elapsed in current sector's wave phase
    phaseTimer: 0,             // countdown frames for 'warning' or 'breather'
    wavePhase: 'push',         // 'push' | 'lull'
    intensity: 0.18,
    adaptive: 0,
    framesSinceHit: 0,
    hitPenalty: 0,             // decaying relief applied when player takes a hit
    budget: 2.0,               // spendable threat points
    spawnCooldown: 30,         // frames before next budget spend check
    bulletCap: 110,
};

/**
 * Base intensity for 1-based sector `sectorNum` (soft-capped with sqrt after sector 6).
 */
export function computeSectorBaseIntensity(sectorNum = 1) {
    const n = Math.max(0, Math.floor(sectorNum) - 1); // 0-indexed internally
    const base = BALANCE.pacing.baseIntensity ?? 0.18;
    const step = BALANCE.pacing.sectorStep ?? 0.13;
    if (n <= 5) {
        return base + step * n;
    }
    const atSix = base + step * 5;
    return atSix + step * Math.sqrt(n - 5);
}

/**
 * Sawtooth wave oscillation: 10s push (+pushBonus ramp) followed by 4s lull (lullRelief).
 */
export function computeWaveOscillation(sectorFrame = 0) {
    const pushFrames = Math.max(60, Math.round((BALANCE.pacing.wavePushSeconds ?? 10) * 60));
    const lullFrames = Math.max(30, Math.round((BALANCE.pacing.waveLullSeconds ?? 4) * 60));
    const cycle = pushFrames + lullFrames;
    const pos = ((sectorFrame % cycle) + cycle) % cycle;

    if (pos < pushFrames) {
        const pushProgress = pos / pushFrames; // 0 -> 1 sawtooth climb
        const bonus = (BALANCE.pacing.pushBonus ?? 0.08) * pushProgress;
        return { wavePhase: 'push', value: bonus, cycleProgress: pushProgress };
    }
    return {
        wavePhase: 'lull',
        value: BALANCE.pacing.lullRelief ?? -0.10,
        cycleProgress: (pos - pushFrames) / lullFrames,
    };
}

/**
 * Adaptive intensity offset clamped to [adaptiveMin, adaptiveMax]:
 * - Eases off immediately after taking a hit and whenever at 1 HP
 * - Nudges intensity up smoothly after 30s without taking a hit
 */
export function computeAdaptiveOffset({
    playerHealth = 3,
    playerMaxHealth = 3,
    framesSinceHit = 0,
    hitPenalty = 0,
} = {}) {
    const minOff = BALANCE.pacing.adaptiveMin ?? -0.12;
    const maxOff = BALANCE.pacing.adaptiveMax ?? 0.10;
    const noHitFrames = Math.max(60, Math.round((BALANCE.pacing.noHitSecondsForPush ?? 30) * 60));

    let offset = -Math.max(0, hitPenalty);
    if (playerHealth <= 1 && playerMaxHealth > 1) {
        offset -= 0.07;
    } else if (playerHealth < playerMaxHealth) {
        offset -= 0.025 * (playerMaxHealth - playerHealth);
    }

    if (framesSinceHit >= noHitFrames && playerHealth > 1) {
        const extraRatio = Math.min(1, (framesSinceHit - noHitFrames) / noHitFrames);
        offset += (0.04 + 0.06 * extraRatio);
    }

    return Math.max(minOff, Math.min(maxOff, offset));
}

/**
 * Compute overall intensity for a given sector & frame state.
 */
export function computeIntensity({
    sector = 1,
    sectorFrame = 0,
    phase = 'waves',
    playerHealth = 3,
    playerMaxHealth = 3,
    framesSinceHit = 0,
    hitPenalty = 0,
} = {}) {
    if (phase === 'breather') {
        return 0.05;
    }
    const sectorFramesTotal = Math.max(60, Math.round((BALANCE.pacing.sectorSeconds ?? 75) * 60));
    const sectorBase = computeSectorBaseIntensity(sector);
    const progress = Math.max(0, Math.min(1, sectorFrame / sectorFramesTotal));
    const ramp = (BALANCE.pacing.sectorRamp ?? 0.12) * progress;
    const wave = phase === 'waves' ? computeWaveOscillation(sectorFrame).value : 0;
    const adaptive = computeAdaptiveOffset({ playerHealth, playerMaxHealth, framesSinceHit, hitPenalty });
    return Math.max(0.08, Math.min(1.35, sectorBase + ramp + wave + adaptive));
}

/**
 * Compute the soft cap on active enemy bullets for a given intensity.
 */
export function computeEnemyBulletCap(intensity = pacingState.intensity) {
    const minCap = BALANCE.caps.enemyBulletsMin ?? 110;
    const maxCap = BALANCE.caps.enemyBulletsMax ?? 260;
    const norm = Math.max(0, Math.min(1, (intensity - 0.15) / 0.85));
    return Math.round(minCap + (maxCap - minCap) * norm);
}

/**
 * Returns true if an enemy is allowed to fire new bullets without exceeding the soft cap.
 */
export function canEnemyFire(currentBulletCount = 0, bulletsToFire = 1, intensity = pacingState.intensity) {
    const cap = pacingState.bulletCap || computeEnemyBulletCap(intensity);
    if (currentBulletCount >= cap) return false;
    // Allow the volley if we are below cap (don't clip mid-volley unless already at cap)
    return true;
}

export function resetPacingDirector(startingSector = 1) {
    pacingState.sector = Math.max(1, Math.floor(startingSector));
    pacingState.phase = 'waves';
    pacingState.sectorFrame = 0;
    pacingState.phaseTimer = 0;
    pacingState.wavePhase = 'push';
    pacingState.framesSinceHit = 0;
    pacingState.hitPenalty = 0;
    pacingState.budget = 2.5;
    pacingState.spawnCooldown = 25;
    pacingState.adaptive = 0;
    pacingState.intensity = computeIntensity({
        sector: pacingState.sector,
        sectorFrame: 0,
        phase: 'waves',
    });
    pacingState.bulletCap = computeEnemyBulletCap(pacingState.intensity);
    return pacingState;
}

/**
 * Choose an enemy spawn specification that fits within the available threat budget.
 */
export function pickThreatSpawn({
    budget = pacingState.budget,
    intensity = pacingState.intensity,
    rng = Math.random,
} = {}) {
    if (budget < 1) return null;

    // Build weighted candidate table based on intensity & available budget
    const candidates = [
        { key: 'cubert', weight: 1.5 },
        { key: 'squiddo', weight: 1.3 },
    ];
    if (budget >= 2) {
        candidates.push({ key: 'saucy', weight: 0.7 + intensity * 0.9 });
        candidates.push({ key: 'wormo', weight: 0.35 + intensity * 0.65 });
    }
    if (budget >= 4 && intensity >= 0.22) {
        candidates.push({ key: 'bruiser', weight: 0.4 + intensity * 1.4 });
    }

    const total = candidates.reduce((acc, c) => acc + c.weight, 0);
    let r = rng() * total;
    let chosenKey = candidates[0].key;
    for (const c of candidates) {
        r -= c.weight;
        if (r <= 0) {
            chosenKey = c.key;
            break;
        }
    }

    const spec = ENEMY_THREAT_COSTS[chosenKey];

    // Check if we can trigger a structured formation (unlocked by intensity)
    if (budget >= 2.5 && rng() < 0.35) {
        const formationOptions = [];
        // V-formation: 3 divers (Squiddo)
        if (intensity >= 0.20 && budget >= 3.0) {
            formationOptions.push({
                formation: 'v_formation',
                key: 'squiddo',
                count: 3,
                totalCost: 3.0,
                type: 'default',
                shape: 'triangle',
                behavior: 'diver',
            });
        }
        // Swarm Snake: 6 small Cubert swarmers
        if (intensity >= 0.25 && budget >= 2.5) {
            formationOptions.push({
                formation: 'swarm_snake',
                key: 'cubert',
                count: 6,
                totalCost: 2.5,
                type: 'default',
                shape: 'square',
                behavior: 'swarm',
            });
        }
        // Pincer: 2 enemies from opposite edges
        if (intensity >= 0.32 && budget >= 3.0) {
            formationOptions.push({
                formation: 'pincer',
                key: 'wormo',
                count: 2,
                totalCost: 3.0,
                type: 'default',
                shape: 'oblongRectangle',
                behavior: 'minelayer',
                horizontal: true,
            });
        }
        // Line sweep: 4 enemies across the top
        if (intensity >= 0.40 && budget >= 3.5) {
            formationOptions.push({
                formation: 'line_sweep',
                key: 'squiddo',
                count: 4,
                totalCost: 3.5,
                type: 'default',
                shape: 'triangle',
                behavior: 'diver',
            });
        }
        // Ring drop: 5 enemies dropping in an arc
        if (intensity >= 0.50 && budget >= 4.5) {
            formationOptions.push({
                formation: 'ring_drop',
                key: 'saucy',
                count: 5,
                totalCost: 4.5,
                type: 'default',
                shape: 'oblongRectangle',
                behavior: 'sniper',
            });
        }

        if (formationOptions.length > 0) {
            const pick = formationOptions[Math.floor(rng() * formationOptions.length)];
            return pick;
        }
    }

    // During push phase with ample budget, occasionally spawn a small 3-enemy mini-pack of 1-cost enemies
    if (spec.cost === 1 && budget >= 2.5 && rng() < 0.22) {
        return {
            ...spec,
            key: chosenKey,
            count: 3,
            totalCost: 2.2,
            isBurst: true,
        };
    }

    return {
        ...spec,
        key: chosenKey,
        count: 1,
        totalCost: spec.cost,
        isBurst: false,
    };
}

/**
 * Advance the Pacing Director by one frame.
 * Returns high-level actions for `game.js` to execute (`spawnEnemies`, `triggerBossWarning`, `spawnBoss`, `advanceSector`).
 */
export function stepPacingDirector({
    playerHealth = 3,
    playerMaxHealth = 3,
    activeEnemies = 0,
    bossActive = false,
    playfieldSpawnScale = 1,
    rng = Math.random,
} = {}) {
    const actions = {
        spawns: [],
        triggerWarning: false,
        spawnBoss: false,
        sectorAdvanced: false,
    };

    pacingState.framesSinceHit++;
    if (pacingState.hitPenalty > 0) {
        pacingState.hitPenalty = Math.max(0, pacingState.hitPenalty - 0.00035);
    }

    const waveInfo = computeWaveOscillation(pacingState.sectorFrame);
    pacingState.wavePhase = pacingState.phase === 'waves' ? waveInfo.wavePhase : pacingState.phase;
    pacingState.adaptive = computeAdaptiveOffset({
        playerHealth,
        playerMaxHealth,
        framesSinceHit: pacingState.framesSinceHit,
        hitPenalty: pacingState.hitPenalty,
    });
    pacingState.intensity = computeIntensity({
        sector: pacingState.sector,
        sectorFrame: pacingState.sectorFrame,
        phase: pacingState.phase,
        playerHealth,
        playerMaxHealth,
        framesSinceHit: pacingState.framesSinceHit,
        hitPenalty: pacingState.hitPenalty,
    });
    pacingState.bulletCap = computeEnemyBulletCap(pacingState.intensity);

    const sectorFramesTotal = Math.max(60, Math.round((BALANCE.pacing.sectorSeconds ?? 75) * 60));

    if (pacingState.phase === 'waves') {
        pacingState.sectorFrame++;

        if (pacingState.sectorFrame >= sectorFramesTotal) {
            pacingState.phase = 'warning';
            pacingState.phaseTimer = Math.max(1, Math.round((BALANCE.pacing.warningSeconds ?? 2) * 60));
            actions.triggerWarning = true;
            return actions;
        }

        // Accumulate threat budget (slower during lull so lulls feel genuinely calmer)
        const baseRate = BALANCE.pacing.baseBudgetPerSec ?? 1.15;
        const scaleRate = BALANCE.pacing.intensityBudgetScale ?? 2.35;
        const lullFactor = pacingState.wavePhase === 'lull' ? 0.35 : 1.0;
        const perFrameBudget = ((baseRate + pacingState.intensity * scaleRate) / 60) * lullFactor * (playfieldSpawnScale || 1);
        const maxBudget = BALANCE.pacing.maxStoredBudget ?? 10;
        pacingState.budget = Math.min(maxBudget, pacingState.budget + perFrameBudget);

        if (pacingState.spawnCooldown > 0) {
            pacingState.spawnCooldown--;
        }

        // Spend budget when cooldown expires and screen isn't overcrowded
        const maxConcurrentEnemies = Math.round(4 + pacingState.intensity * 10);
        if (pacingState.spawnCooldown <= 0 && activeEnemies < maxConcurrentEnemies && pacingState.budget >= 1) {
            const pick = pickThreatSpawn({
                budget: pacingState.budget,
                intensity: pacingState.intensity,
                rng,
            });
            if (pick) {
                pacingState.budget = Math.max(0, pacingState.budget - pick.totalCost);
                actions.spawns.push(pick);
                // Cooldown between spawn packages: shorter at higher intensity, longer in lulls
                const baseCd = Math.max(18, Math.round(58 - pacingState.intensity * 32));
                pacingState.spawnCooldown = pacingState.wavePhase === 'lull' ? Math.round(baseCd * 1.65) : baseCd;
            }
        }
    } else if (pacingState.phase === 'warning') {
        pacingState.phaseTimer--;
        if (pacingState.phaseTimer <= 0 && !bossActive) {
            pacingState.phase = 'boss';
            actions.spawnBoss = true;
        }
    } else if (pacingState.phase === 'boss') {
        // Boss fight continues until notifyBossDefeated() transitions to 'breather'
    } else if (pacingState.phase === 'breather') {
        pacingState.phaseTimer--;
        if (pacingState.phaseTimer <= 0) {
            pacingState.sector++;
            pacingState.phase = 'waves';
            pacingState.sectorFrame = 0;
            pacingState.budget = 2.0;
            pacingState.spawnCooldown = 30;
            actions.sectorAdvanced = true;
            emit('sector:started', { sector: pacingState.sector });
        }
    }

    return actions;
}

export function notifyBossSpawned() {
    pacingState.phase = 'boss';
    pacingState.phaseTimer = 0;
}

export function notifyBossDefeated() {
    pacingState.phase = 'breather';
    pacingState.phaseTimer = Math.max(1, Math.round((BALANCE.pacing.breatherSeconds ?? 6) * 60));
    pacingState.budget = 0;
    emit('sector:breather', { sector: pacingState.sector, durationFrames: pacingState.phaseTimer });
}

const onGameStart = () => resetPacingDirector(1);
const onPlayerHit = () => {
    pacingState.framesSinceHit = 0;
    pacingState.hitPenalty = Math.min(0.12, pacingState.hitPenalty + 0.06);
};
const onBossKilled = () => {
    notifyBossDefeated();
};

export function initPacingDirectorEvents() {
    on('game:start', onGameStart);
    on('player:hit', onPlayerHit);
    on('boss:killed', onBossKilled);
}
